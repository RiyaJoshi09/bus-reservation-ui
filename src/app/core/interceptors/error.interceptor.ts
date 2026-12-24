
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Inject, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ErrorResponse } from '../models/auth.models';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

/** With responseType 'text', an error body arrives as a string, so parse it. */
function readBody(err: HttpErrorResponse): Partial<ErrorResponse> {
  const body = err.error;
  if (typeof body === 'string') {
    try { return JSON.parse(body); }
    catch { return body.trim() ? { message: body } : {}; }
  }
  return body && typeof body === 'object' ? body : {};
}

/** Only used when the server sent no message of its own. */
function fallbackMessage(status: number): string {
  if (status === 0) return 'Cannot reach the server. Check your connection and try again.';
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status >= 500) return 'The server ran into a problem. Please try again.';
  return 'Something went wrong. Please try again.';
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/auth/')) {
        auth.logout();
      }

      const body = readBody(err);
      if (err.status === 403 && body?.error === 'ACCOUNT_DISABLED' && auth.isLoggedIn()) {
        auth.logout();
        router.navigate(['/login'], { queryParams: { reason: 'provider-inactive' } });
      }


      const serverMessage = typeof body.message === 'string' && body.message.trim() ? body.message : null;

      const normalised: ErrorResponse = {
        timestamp: body.timestamp ?? new Date().toISOString(),
        httpStatus: body.httpStatus ?? err.status,
        error: body.error ?? err.statusText,
        message: serverMessage ?? fallbackMessage(err.status),
      };
      return throwError(() => normalised);
    })
  );
};
