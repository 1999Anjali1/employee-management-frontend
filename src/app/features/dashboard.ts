import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { formatDate } from '../core/dates';
import { loader } from '../core/loader';
import { Session } from '../core/session';
import { LeaveActions } from './leave-actions';
import { LeaveBalances } from './leave-balances';
import {
  Avatar,
  Button,
  Card,
  DayPipe,
  DaysPipe,
  PageHeader,
  RangePipe,
  Stat,
  State,
  Status,
} from '../shared';

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    LeaveActions,
    LeaveBalances,
    Avatar,
    Button,
    Card,
    PageHeader,
    Stat,
    State,
    Status,
    DayPipe,
    DaysPipe,
    RangePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header [heading]="'Hello, ' + firstName()" [text]="subtitle()">
      <a appButton variant="primary" icon="heroPlus" routerLink="/leave" [queryParams]="{ new: 1 }"
        >Request leave</a
      >
    </app-page-header>

    @if (page.data(); as d) {
      @if (d.totals; as t) {
        <div class="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <app-stat label="Employees" icon="heroUsers" link="/people" [value]="t.employees" />
          <app-stat
            label="Joined in the last 90 days"
            icon="heroUserPlus"
            link="/people"
            [value]="t.recent_hires"
          />
          <app-stat
            label="Away today"
            icon="heroSun"
            link="/calendar"
            [value]="awayToday().length"
          />
          <app-stat
            label="Documents to renew"
            icon="heroDocumentText"
            link="/documents"
            [value]="d.expiring?.length ?? 0"
            [warn]="!!d.expiring?.length"
          />
        </div>
      }
      <div class="grid items-start gap-6 lg:grid-cols-3">
        <div class="space-y-6 lg:col-span-2">
          @if (d.pending; as p) {
            <app-card heading="Waiting for your decision">
              @if (p.total) {
                <a
                  actions
                  class="text-sm font-medium text-brand hover:underline"
                  routerLink="/leave"
                  [queryParams]="{ tab: 'team' }"
                  >See all {{ p.total }}</a
                >
              }
              <ul class="divide-y divide-line">
                @for (r of p.items; track r.id) {
                  <li class="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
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
                  <li>
                    <app-state
                      icon="heroCheckCircle"
                      empty="No requests are waiting. You are up to date."
                    />
                  </li>
                }
              </ul>
            </app-card>
          }
          @if (!d.totals) {
            <app-card heading="Your leave this year">
              <a actions class="text-sm font-medium text-brand hover:underline" routerLink="/leave"
                >Open leave</a
              >
              <app-leave-balances [balances]="d.balances" />
              @if (d.my_leave.length) {
                <ul class="divide-y divide-line border-t border-line">
                  @for (r of d.my_leave; track r.id) {
                    <li class="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                      <span
                        ><span class="font-medium">{{ r.type_name }}</span
                        ><span class="block text-muted">{{ r | range }}</span></span
                      ><app-status [value]="r.status" />
                    </li>
                  }
                </ul>
              }
            </app-card>
          }
          @if (d.by_department; as departments) {
            <app-card heading="People by department" [padded]="true">
              <ul class="space-y-3.5">
                @for (x of departments; track x.name) {
                  <li class="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 text-sm">
                    <span class="truncate">{{ x.name }}</span><span
                      class="h-2.5 rounded-full bg-canvas"
                      ><span
                        class="block h-full rounded-full bg-brand"
                        [style.width.%]="(x.people / departments[0].people) * 100"
                      ></span></span
                    ><span class="text-right font-semibold tabular-nums">{{ x.people }}</span>
                  </li>
                }
              </ul>
            </app-card>
          }
          @if (d.team; as team) {
            <app-card heading="Your team">
              <ul class="grid p-2 sm:grid-cols-2">
                @for (m of team; track m.id) {
                  <li>
                    <a
                      class="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-canvas"
                      [routerLink]="['/people', m.id]"
                      ><app-avatar [name]="m.name" /><span class="text-sm"
                        ><span class="block font-medium">{{ m.name }}</span
                        ><span class="text-muted">{{ m.position }}</span></span
                      ></a
                    >
                  </li>
                }
              </ul>
            </app-card>
          }
        </div>
        <div class="space-y-6">
          <app-card heading="Away soon">
            <a actions class="text-sm font-medium text-brand hover:underline" routerLink="/calendar"
              >Calendar</a
            >
            <ul class="divide-y divide-line">
              @for (a of d.away.slice(0, 6); track a.id) {
                <li class="flex items-center gap-3 px-5 py-3 text-sm">
                  <app-avatar size="sm" [name]="a.employee_name" /><span
                    ><span class="block font-medium">{{ a.employee_name }}</span
                    ><span class="text-muted">{{ a | range }}</span></span
                  >
                </li>
              } @empty {
                <li><app-state icon="heroSun" empty="Nobody is away in the next two weeks." /></li>
              }
            </ul>
          </app-card>
          <app-card [heading]="d.expiring ? 'Documents to renew' : 'Your documents'">
            <a
              actions
              class="text-sm font-medium text-brand hover:underline"
              routerLink="/documents"
              >See all</a
            >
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
                <li><app-state icon="heroDocumentText" empty="No documents to renew." /></li>
              }
            </ul>
          </app-card>
        </div>
      </div>
    } @else {
      <app-card
        ><app-state [loading]="page.loading()" [error]="page.error()" (retry)="page.reload()"
      /></app-card>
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
