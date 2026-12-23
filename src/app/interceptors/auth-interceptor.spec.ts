import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE } from '../services/api';
import { Auth } from '../services/auth';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  const navigate = vi.fn();
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: Auth;

  beforeEach(() => {
    localStorage.clear();
    navigate.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate } }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
  });

  it('sends the token to our API', () => {
    auth.startSession({ id: 1 }, 'abc');
    http.get(`${API_BASE}/get_quests.php`).subscribe();
    const req = backend.expectOne(`${API_BASE}/get_quests.php`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('never sends the token to other hosts, including lookalikes', () => {
    auth.startSession({ id: 1 }, 'abc');
    for (const url of ['https://example.com/x', `${API_BASE}.example.com/x`]) {
      http.get(url).subscribe();
      expect(backend.expectOne(url).request.headers.has('Authorization')).toBe(false);
    }
  });

  it('logs out when the API rejects the token', () => {
    auth.startSession({ id: 1 }, 'abc');
    http.get(`${API_BASE}/x.php`).subscribe({ error: () => {} });
    backend.expectOne(`${API_BASE}/x.php`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.getToken()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('asks people logged in before tokens existed to log in again', () => {
    auth.startSession({ id: 1 });
    http.get(`${API_BASE}/x.php`).subscribe({ error: () => {} });
    backend.expectOne(`${API_BASE}/x.php`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('keeps the session on other errors', () => {
    auth.startSession({ id: 1 }, 'abc');
    http.get(`${API_BASE}/x.php`).subscribe({ error: () => {} });
    backend.expectOne(`${API_BASE}/x.php`).flush({}, { status: 500, statusText: 'Error' });
    expect(auth.isLoggedIn()).toBe(true);
  });
});
