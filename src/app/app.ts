import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { Toasts } from './ui/toasts';

/** The first page waits for the server. A free server can sleep, so say what is happening. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toasts],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (starting()) {
      <main
        class="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center"
        role="status"
      >
        <img src="favicon.svg" alt="" class="size-12 animate-pulse" />
        <p class="font-medium">Opening EMS Suite…</p>
        @if (slow()) {
          <p class="max-w-xs text-sm text-muted">
            The free server is waking up. This can take about a minute.
          </p>
        }
      </main>
    }
    <router-outlet /><app-toasts />
  `,
})
export class App {
  private readonly ready = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      take(1),
      map(() => true),
    ),
    { initialValue: false },
  );
  protected readonly starting = computed(() => !this.ready());
  protected readonly slow = signal(false);

  constructor() {
    setTimeout(() => this.slow.set(true), 3000);
  }
}
