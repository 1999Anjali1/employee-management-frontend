import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { Api } from './api';
import { Role, User } from './models';
import { Session } from './session';

/** Asks the server once who is signed in, then remembers it. */
function currentUser(): Observable<User | null> {
  const session = inject(Session);
  const known = session.user();
  if (known !== undefined) return of(known);
  return inject(Api)
    .me()
    .pipe(
      catchError(() => of(null)),
      map((user) => {
        session.user.set(user);
        return user;
      }),
    );
}

export const signedIn: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return currentUser().pipe(
    map((user) =>
      user
        ? true
        : router.createUrlTree(['/login'], {
            queryParams: state.url === '/' ? {} : { returnUrl: state.url },
          }),
    ),
  );
};

export const guestOnly: CanActivateFn = () => {
  const router = inject(Router);
  return currentUser().pipe(map((user) => (user ? router.createUrlTree(['/']) : true)));
};

/** Hides pages that would not work. The server checks the role again on every request. */
export const roles =
  (...allowed: Role[]): CanActivateFn =>
  () => {
    const user = inject(Session).user();
    return (!!user && allowed.includes(user.role)) || inject(Router).createUrlTree(['/']);
  };
