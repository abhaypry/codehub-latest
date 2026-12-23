import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';

/**
 * Angular App Configuration
 * Sets up:
 * - Global error listeners (catches uncaught errors)
 * - Router (URL routing + navigation)
 * - HttpClient (makes requests to API)
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(), // Catch JS errors
    provideRouter(routes), // Enable routing
    provideHttpClient(withInterceptors([authInterceptor])) // HTTP requests + login token
  ]
};
