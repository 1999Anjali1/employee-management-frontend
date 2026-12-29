import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIcon } from '@ng-icons/core';
import { filter, of } from 'rxjs';
import { Api } from '../core/api';
import { Session } from '../core/session';

const ROLE_NAMES = { admin: 'HR admin', manager: 'Manager', employee: 'Employee' };
import { AssistantPanel } from '../core/assistant-panel';
import { Changes } from '../core/changes';
import { loader } from '../core/loader';
import { LeaveRequest, Page } from '../core/models';
import { Assistant } from './assistant/assistant';
import { Avatar, Button, Menu, MenuItem } from '../shared';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, Assistant, Avatar, Button, Menu],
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
      <div class="fixed inset-0 z-20 bg-nav/50 lg:hidden" (click)="menu.set(false)"></div>
    }
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-62 flex-col bg-nav text-white transition-transform lg:visible lg:translate-x-0"
      [class]="menu() ? 'translate-x-0' : 'invisible -translate-x-full'"
    >
      <a
        routerLink="/"
        class="flex h-17 items-center gap-3 px-6 text-lg font-semibold tracking-tight"
        ><img src="favicon.svg" alt="" class="size-8" />EMS Suite</a
      >
      <nav class="flex-1 space-y-1 px-3 py-3" aria-label="Main">
        @for (item of nav(); track item.path) {
          <a
            [routerLink]="item.path"
            routerLinkActive="bg-white/14! text-white!"
            [routerLinkActiveOptions]="{ exact: item.path === '/' }"
            ariaCurrentWhenActive="page"
            class="flex h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-white"
          >
            <ng-icon [name]="item.icon" class="text-xl" /><span class="flex-1">{{
              item.name
            }}</span>
            @if (item.path === '/leave' && waiting.data()?.total; as n) {
              <span class="rounded-full bg-brand px-2 py-0.5 text-xs text-white"
                >{{ n }}<span class="sr-only"> waiting for your decision</span></span
              >
            }
          </a>
        }
      </nav>
    </aside>

    <div class="lg:pl-62">
      <header
        class="sticky top-0 z-10 flex h-17 items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-8"
      >
        <button
          appButton
          variant="ghost"
          size="icon"
          icon="heroBars3"
          type="button"
          class="lg:hidden"
          aria-label="Open menu"
          [attr.aria-expanded]="menu()"
          (click)="menu.set(true)"
        ></button>
        <span class="font-semibold lg:hidden">EMS Suite</span>
        <span class="hidden text-sm text-muted lg:block">Signed in as {{ roleName() }}</span>
        <div class="flex items-center gap-2 sm:gap-3">
          <button
            appButton
            variant="soft"
            type="button"
            icon="heroChatBubbleLeftRight"
            (click)="assistant.open.set(true)"
          >
            <span class="max-sm:sr-only">Ask assistant</span>
          </button>
          <app-menu
            label="Your account"
            [items]="account"
            (picked)="$event === 'out' ? signOut() : open($event)"
          >
            <span class="flex items-center gap-2.5 p-1 sm:pr-3"
              ><app-avatar [name]="user().name" /><span
                class="hidden text-sm font-medium sm:block"
                >{{ user().name }}</span
              ><ng-icon name="heroChevronDown" class="text-muted max-sm:hidden"
            /></span>
          </app-menu>
        </div>
      </header>
      <main
        #main
        id="content"
        tabindex="-1"
        class="mx-auto max-w-6xl px-4 pt-7 pb-16 outline-none sm:px-8"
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
  private readonly changes = inject(Changes);
  protected readonly assistant = inject(AssistantPanel);
  protected readonly menu = signal(false);
  protected readonly account: MenuItem[] = [
    { id: 'record', label: 'My record', icon: 'heroUser' },
    { id: 'account', label: 'Account and password', icon: 'heroPencilSquare' },
    { id: 'out', label: 'Sign out', icon: 'heroArrowRightOnRectangle' },
  ];
  protected readonly waiting = loader(
    () => (
      this.changes.leave(),
      this.session.canDecide()
        ? this.api.leave({ scope: 'team', status: 'pending', pageSize: 1 })
        : of<Page<LeaveRequest> | undefined>(undefined)
    ),
  );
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

  protected open(id: string) {
    const employee = this.session.user()?.employee_id;
    this.router.navigate(id === 'record' && employee ? ['/people', employee] : ['/account']);
  }

  protected signOut() {
    this.assistant.open.set(false);
    const leave = () => {
      this.session.user.set(null);
      this.router.navigate(['/login']);
    };
    this.api.signOut().subscribe({ next: leave, error: leave });
  }
}
