import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Session } from './session';

/** An error with a message that is ready to show, and the wrong fields if it was a form. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);
  return next(request.clone({ setHeaders: { 'X-Requested-With': 'ems-suite' } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && session.user()) {
        session.user.set(null);
        router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      const message =
        error.error?.error ??
        (error.status === 0 || error.status >= 502
          ? 'The server cannot be reached. Please try again in a moment.'
          : 'Something went wrong. Please try again.');
      return throwError(() => new ApiError(message, error.status, error.error?.fields));
    }),
  );
};
