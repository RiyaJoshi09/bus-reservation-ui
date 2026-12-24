import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';


const COOKIE_PATHS = ['/auth/login', '/auth/google', '/auth/refresh', '/auth/logout'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // These four calls send or receive the refresh cookie. No Bearer header, but the cookie must travel.
  if (COOKIE_PATHS.some((p) => req.url.includes(p))) {
    return next(req.clone({ withCredentials: true }));
  }

  const sentToken = auth.token();

  return next(withBearer(req, sentToken)).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401) {
        return throwError(() => err);
      }

      // Another request has already refreshed while this one was in flight: just retry with the new token.
      const current = auth.token();
      if (current && current !== sentToken) {
        return next(withBearer(req, current));
      }

      return auth.refreshAccessToken().pipe(
        catchError((refreshError) => {                    // refresh failed: the session is really over
          auth.clearSession();
          router.navigate(['/login'], { queryParams: { reason: 'expired' } });
          return throwError(() => refreshError);
        }),
        switchMap((token) => next(withBearer(req, token))),   // refresh worked: replay the original request
      );
    }),
  );
};

function withBearer(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}
