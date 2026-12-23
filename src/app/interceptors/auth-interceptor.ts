import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE } from '../services/api';
import { Auth } from '../services/auth';

/**
 * Sends the login token to our own API only (never to other hosts).
 * If the API rejects the token, or the session has none, the session is cleared and the user logs in again.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();

  if (!req.url.startsWith(`${API_BASE}/`)) return next(req);

  const apiReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(apiReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // Ignore late 401s from requests sent with an older token
      if (err.status === 401 && auth.getToken() === token) {
        auth.clearSession();
        router.navigate(['/login']);
      }
      return throwError(() => err);
    })
  );
};
