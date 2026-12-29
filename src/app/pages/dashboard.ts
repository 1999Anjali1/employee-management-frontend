import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { formatDate } from '../core/dates';
import { loader } from '../core/loader';
import { Session } from '../core/session';
import { Avatar, State, Status } from '../ui/bits';
import { LeaveActions } from '../ui/leave-actions';
import { DayPipe, DaysPipe, RangePipe } from '../ui/pipes';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Avatar, State, Status, LeaveActions, DayPipe, DaysPipe, RangePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1>Hello, {{ firstName() }}</h1>
        <p class="mt-1 text-muted">{{ subtitle() }}</p>
      </div>
      <a class="btn btn-main" routerLink="/leave" [queryParams]="{ new: 1 }">Request leave</a>
    </header>

    @if (page.data(); as d) {
      @if (d.totals; as t) {
        <dl class="card mb-5 grid grid-cols-2 lg:grid-cols-4">
          @for (
            item of [
              { label: 'Employees', value: t.employees, link: '/people' },
              { label: 'Joined in the last 90 days', value: t.recent_hires, link: '/people' },
              { label: 'Away today', value: awayToday().length, link: '/calendar' },
              { label: 'Documents to renew', value: d.expiring?.length ?? 0, link: '/documents' },
            ];
            track item.label
          ) {
            <a
              [routerLink]="item.link"
              class="flex flex-col-reverse justify-end border-line px-5 py-4 not-last:border-r hover:bg-canvas max-lg:odd:border-r max-lg:nth-2:border-r-0 max-lg:nth-[-n+2]:border-b"
            >
              <dt class="text-sm text-muted">{{ item.label }}</dt>
              <dd class="text-3xl font-semibold tabular-nums">{{ item.value }}</dd>
            </a>
          }
        </dl>
      }

      <div class="grid items-start gap-5 lg:grid-cols-3">
        <div class="space-y-5 lg:col-span-2">
          @if (d.pending; as p) {
            <section class="card">
              <div class="flex items-center justify-between border-b border-line px-5 py-4">
                <h2>Waiting for your decision</h2>
                @if (p.total) {
                  <a class="link text-sm" routerLink="/leave" [queryParams]="{ tab: 'team' }"
                    >See all {{ p.total }}</a
                  >
                }
              </div>
              <ul class="divide-y divide-line">
                @for (r of p.items; track r.id) {
                  <li class="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
                    <app-avatar [name]="r.employee_name" />
                    <div class="min-w-48 flex-1">
                      <p class="font-medium">{{ r.employee_name }}</p>
                      <p class="text-sm text-muted">
                        {{ r.type_name }}, {{ r | range }} ({{ r.days | days }})
                      </p>
                    </div>
                    <app-leave-actions [request]="r" />
                  </li>
                } @empty {
                  <li><app-state empty="No requests are waiting. You are up to date." /></li>
                }
              </ul>
            </section>
          }

          @if (!d.totals) {
            <section class="card">
              <h2 class="border-b border-line px-5 py-4">Your leave this year</h2>
              <dl class="grid grid-cols-2 gap-5 p-5 sm:grid-cols-4">
                @for (b of d.balances; track b.code) {
                  <div>
                    <dt class="text-sm text-muted">{{ b.name }}</dt>
                    <dd class="mt-0.5">
                      <span class="text-2xl font-semibold tabular-nums">{{
                        b.remaining ?? b.used
                      }}</span>
                      <span class="ml-1 text-sm text-muted">{{
                        b.entitled === null ? 'used' : 'of ' + b.entitled + ' left'
                      }}</span>
                    </dd>
                  </div>
                }
              </dl>
              @if (d.my_leave.length) {
                <ul class="divide-y divide-line border-t border-line">
                  @for (r of d.my_leave; track r.id) {
                    <li class="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <span>{{ r.type_name }}, {{ r | range }}</span
                      ><app-status [value]="r.status" />
                    </li>
                  }
                </ul>
              }
            </section>
          }

          @if (d.by_department; as departments) {
            <section class="card p-5">
              <h2 class="mb-4">People by department</h2>
              <ul class="space-y-3">
                @for (x of departments; track x.name) {
                  <li class="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 text-sm">
                    <span class="truncate">{{ x.name }}</span><span
                      class="h-2.5 rounded-full bg-canvas"
                      ><span
                        class="block h-full rounded-full bg-brand"
                        [style.width.%]="(x.people / departments[0].people) * 100"
                      ></span></span
                    ><span class="text-right font-medium tabular-nums">{{ x.people }}</span>
                  </li>
                }
              </ul>
            </section>
          }
          @if (d.team; as team) {
            <section class="card">
              <h2 class="border-b border-line px-5 py-4">Your team</h2>
              <ul class="grid sm:grid-cols-2">
                @for (m of team; track m.id) {
                  <li>
                    <a
                      class="flex items-center gap-3 px-5 py-3 hover:bg-canvas"
                      [routerLink]="['/people', m.id]"
                      ><app-avatar [name]="m.name" /><span class="text-sm"
                        ><span class="block font-medium">{{ m.name }}</span
                        ><span class="text-muted">{{ m.position }}</span></span
                      ></a
                    >
                  </li>
                }
              </ul>
            </section>
          }
        </div>

        <div class="space-y-5">
          <section class="card">
            <div class="flex items-center justify-between border-b border-line px-5 py-4">
              <h2>Away in the next two weeks</h2>
            </div>
            <ul class="divide-y divide-line">
              @for (a of d.away.slice(0, 6); track a.id) {
                <li class="px-5 py-3 text-sm">
                  <p class="font-medium">{{ a.employee_name }}</p>
                  <p class="text-muted">{{ a | range }}</p>
                </li>
              } @empty {
                <li><app-state empty="Nobody has approved leave." /></li>
              }
            </ul>
            <a class="link block border-t border-line px-5 py-3 text-sm" routerLink="/calendar"
              >Open calendar</a
            >
          </section>

          <section class="card">
            <h2 class="border-b border-line px-5 py-4">
              {{ d.expiring ? 'Documents to renew' : 'Your documents' }}
            </h2>
            <ul class="divide-y divide-line">
              @for (x of (d.expiring ?? d.my_documents).slice(0, 5); track x.id) {
                <li class="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span
                    ><span class="block font-medium">{{
                      d.expiring ? x.employee_name : x.type_name
                    }}</span
                    ><span class="text-muted"
                      >{{ d.expiring ? x.type_name + ', ' : '' }}{{ x.expiry_date | day }}</span
                    ></span
                  >
                  <app-status
                    [value]="x.status"
                    [text]="x.days_left < 0 ? 'Expired' : (x.days_left | days)"
                  />
                </li>
              } @empty {
                <li><app-state empty="No documents to renew." /></li>
              }
            </ul>
            <a class="link block border-t border-line px-5 py-3 text-sm" routerLink="/documents"
              >Open documents</a
            >
          </section>
        </div>
      </div>
    } @else {
      <div class="card">
        <app-state [loading]="page.loading()" [error]="page.error()" (retry)="page.reload()" />
      </div>
    }
  `,
})
export class Dashboard {
  private readonly api = inject(Api);
  private readonly changes = inject(Changes);
  private readonly session = inject(Session);
  protected readonly page = loader(() => (this.changes.leave(), this.api.dashboard()));
  protected readonly firstName = computed(() => this.session.user()?.name.split(' ')[0]);
  protected readonly awayToday = computed(() => {
    const d = this.page.data();
    return d ? d.away.filter((a) => a.start_date <= d.today && a.end_date >= d.today) : [];
  });
  protected readonly subtitle = computed(() => {
    const d = this.page.data();
    return d ? formatDate(d.today) : '';
  });
}
