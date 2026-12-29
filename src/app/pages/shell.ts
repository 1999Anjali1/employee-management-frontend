import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIcon } from '@ng-icons/core';
import { filter } from 'rxjs';
import { Assistant } from '../assistant/assistant';
import { Api } from '../core/api';
import { Session } from '../core/session';
import { Avatar } from '../ui/bits';

const ROLE_NAMES = { admin: 'HR admin', manager: 'Manager', employee: 'Employee' };

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, Avatar, Assistant],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'menu.set(false)' },
  template: `
    <a
      href="#content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      (click)="$event.preventDefault(); main.focus()"
      >Skip to content</a
    >

    @if (menu()) {
      <div class="fixed inset-0 z-20 bg-ink/40 lg:hidden" (click)="menu.set(false)"></div>
    }
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-line bg-white transition-transform lg:visible lg:translate-x-0"
      [class]="menu() ? 'translate-x-0' : 'invisible -translate-x-full'"
    >
      <a routerLink="/" class="flex h-16 items-center gap-2.5 px-5 font-semibold"
        ><img src="favicon.svg" alt="" class="size-7" />EMS Suite</a
      >
      <nav class="flex-1 space-y-1 px-3 py-2" aria-label="Main">
        @for (item of nav(); track item.path) {
          <a
            [routerLink]="item.path"
            routerLinkActive="bg-brand-soft text-brand-dark"
            [routerLinkActiveOptions]="{ exact: item.path === '/' }"
            ariaCurrentWhenActive="page"
            class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-canvas hover:text-ink"
          >
            <ng-icon [name]="item.icon" class="text-xl" />{{ item.name }}
          </a>
        }
      </nav>
      <div class="flex items-center gap-1 border-t border-line p-3">
        <a
          routerLink="/account"
          class="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 hover:bg-canvas"
        >
          <app-avatar [name]="user().name" />
          <span class="min-w-0 text-sm leading-tight"
            ><span class="block truncate font-medium">{{ user().name }}</span
            ><span class="text-muted">{{ roleName() }}</span></span
          >
        </a>
        <button
          type="button"
          class="btn-icon"
          aria-label="Sign out"
          title="Sign out"
          (click)="signOut()"
        >
          <ng-icon name="heroArrowRightOnRectangle" />
        </button>
      </div>
    </aside>

    <div class="lg:pl-60">
      <header
        class="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden"
      >
        <button
          type="button"
          class="btn-icon"
          aria-label="Open menu"
          [attr.aria-expanded]="menu()"
          (click)="menu.set(true)"
        >
          <ng-icon name="heroBars3" />
        </button>
        <span class="font-semibold">EMS Suite</span><span class="size-10"></span>
      </header>
      <main
        #main
        id="content"
        tabindex="-1"
        class="mx-auto max-w-6xl px-4 pt-6 pb-28 outline-none sm:px-8 lg:pt-9"
      >
        <router-outlet />
      </main>
    </div>
    <app-assistant />
  `,
})
export class Shell {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  protected readonly menu = signal(false);
  protected readonly user = computed(
    () => this.session.user() ?? { name: '…', role: 'employee' as const },
  );
  protected readonly roleName = computed(() => ROLE_NAMES[this.user().role]);
  protected readonly nav = computed(() => [
    { path: '/', name: 'Home', icon: 'heroHome' },
    { path: '/people', name: 'People', icon: 'heroUsers' },
    { path: '/leave', name: 'Leave', icon: 'heroSun' },
    { path: '/calendar', name: 'Calendar', icon: 'heroCalendarDays' },
    { path: '/documents', name: 'Documents', icon: 'heroDocumentText' },
    ...(this.session.isAdmin() ? [{ path: '/activity', name: 'Activity', icon: 'heroClock' }] : []),
  ]);

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menu.set(false));
  }

  protected signOut() {
    const leave = () => {
      this.session.user.set(null);
      this.router.navigate(['/login']);
    };
    this.api.signOut().subscribe({ next: leave, error: leave });
  }
}
