import { computed, signal, Signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, Observable, switchMap } from 'rxjs';

export interface Loader<T> {
  data: Signal<T | undefined>;
  error: Signal<string>;
  loading: Signal<boolean>;
  reload(): void;
}

/**
 * Loads data now and again whenever a signal read inside `source` changes.
 * An answer to an older question is dropped, and old data stays visible while new data loads.
 */
export function loader<T>(source: () => Observable<T>): Loader<T> {
  const data = signal<T | undefined>(undefined);
  const error = signal('');
  const loading = signal(true);
  const version = signal(0);

  toObservable(computed(() => (version(), source())))
    .pipe(
      switchMap((request) => {
        loading.set(true);
        error.set('');
        return request.pipe(
          catchError((err: Error) => {
            error.set(err.message);
            return EMPTY;
          }),
          finalize(() => loading.set(false)),
        );
      }),
      takeUntilDestroyed(),
    )
    .subscribe((value) => data.set(value));

  return { data, error, loading, reload: () => version.update((v) => v + 1) };
}
