import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { addDays, formatRange, isWeekend, today, weekday } from '../core/dates';
import { loader } from '../core/loader';
import { Absence } from '../core/models';
import { Button, Card, PageHeader, Select, State } from '../shared';

@Component({
  selector: 'app-calendar',
  imports: [RouterLink, Button, Card, PageHeader, Select, State],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header heading="Calendar" text="Approved leave. Fridays and Saturdays are shaded.">
      <app-select
        class="w-52 max-sm:w-full"
        label="Department"
        [options]="departmentOptions()"
        [(value)]="department"
      />
      <div class="flex items-center rounded-lg border border-line bg-white shadow-card">
        <button
          appButton
          variant="ghost"
          size="icon"
          icon="heroChevronLeft"
          type="button"
          aria-label="Previous month"
          (click)="move(-1)"
        ></button>
        <span class="w-36 text-center text-sm font-semibold" aria-live="polite">{{ title() }}</span>
        <button
          appButton
          variant="ghost"
          size="icon"
          icon="heroChevronRight"
          type="button"
          aria-label="Next month"
          (click)="move(1)"
        ></button>
      </div>
      <button appButton type="button" (click)="move(0)">Today</button>
    </app-page-header>
    <app-card>
      @if (list.data() && people().length) {
        <ul class="divide-y divide-line md:hidden">
          @for (p of people(); track p.id) {
            @for (a of p.leave; track a.id) {
              <li class="px-5 py-3 text-sm">
                <p class="font-medium">{{ p.name }}</p>
                <p class="text-muted">{{ a.type_name }}, {{ range(a) }}</p>
              </li>
            }
          }
        </ul>
        <div
          class="overflow-x-auto max-md:hidden"
          tabindex="0"
          role="region"
          aria-label="Leave this month"
        >
          <div class="min-w-[56rem]" [class.opacity-60]="list.loading()">
            <div
              class="grid border-b border-line text-center text-xs text-muted"
              [style.grid-template-columns]="columns()"
              aria-hidden="true"
            >
              <span></span>
              @for (d of days(); track d) {
                <span
                  class="py-2"
                  [class.bg-canvas]="weekend(d)"
                  [class.font-semibold]="d === now"
                  [class.text-brand]="d === now"
                  >{{ day(d) }}<br />{{ number(d) }}</span
                >
              }
            </div>
            <ul class="divide-y divide-line">
              @for (p of people(); track p.id) {
                <li
                  class="relative grid min-h-12 items-center"
                  [style.grid-template-columns]="columns()"
                >
                  @for (d of days(); track d; let i = $index) {
                    @if (weekend(d)) {
                      <span
                        class="row-start-1 h-full bg-canvas"
                        [style.grid-column]="i + 2"
                        aria-hidden="true"
                      ></span>
                    }
                  }
                  <a
                    class="row-start-1 truncate px-5 text-sm font-medium hover:text-brand hover:underline"
                    [routerLink]="['/people', p.id]"
                    >{{ p.name }}</a
                  >
                  @for (a of p.leave; track a.id) {
                    <span
                      class="z-[1] row-start-1 mx-0.5 truncate rounded-md bg-brand px-2.5 py-1.5 text-xs text-white"
                      [style.grid-column]="column(a)"
                      [title]="a.type_name + ', ' + range(a)"
                      ><span class="sr-only">{{ range(a) }}: </span
                      ><span [class.sr-only]="short(a)">{{ a.type_name }}</span
                      >&nbsp;</span
                    >
                  }
                </li>
              }
            </ul>
          </div>
        </div>
      } @else {
        <app-state
          icon="heroSun"
          [loading]="list.loading()"
          [error]="list.error()"
          empty="Nobody has approved leave this month."
          (retry)="list.reload()"
        />
      }
    </app-card>
    <p class="mt-3 text-sm text-muted">
      Colleagues see that someone is away, but not why. Only HR and the manager see the type of
      leave.
    </p>
  `,
})
export class Calendar {
  private readonly api = inject(Api);
  private readonly changes = inject(Changes);
  protected readonly now = today();
  private readonly month = signal(today().slice(0, 7));
  protected readonly department = signal('');
  protected readonly departments = toSignal(this.api.departments(), {
    initialValue: [] as string[],
  });
  protected readonly days = computed(() => {
    const list: string[] = [];
    for (let d = `${this.month()}-01`; d.startsWith(this.month()); d = addDays(d, 1)) list.push(d);
    return list;
  });
  protected readonly title = computed(() =>
    new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${this.month()}-01T00:00:00Z`),
    ),
  );
  protected readonly columns = computed(
    () => `11rem repeat(${this.days().length}, minmax(1.4rem, 1fr))`,
  );
  protected readonly list = loader(
    () => (
      this.changes.leave(),
      this.api.calendar(this.days()[0], this.days().at(-1)!, this.department())
    ),
  );
  protected readonly people = computed(() => {
    const map = new Map<number, { id: number; name: string; leave: Absence[] }>();
    for (const a of this.list.data() ?? []) {
      if (a.start_date > this.days().at(-1)! || a.end_date < this.days()[0]) continue; // still the old month while loading
      if (!map.has(a.employee_id))
        map.set(a.employee_id, { id: a.employee_id, name: a.employee_name, leave: [] });
      map.get(a.employee_id)!.leave.push(a);
    }
    return [...map.values()];
  });
  protected readonly weekend = isWeekend;
  protected readonly day = weekday;
  protected number = (iso: string) => Number(iso.slice(8));
  protected range = (a: Absence) => formatRange(a.start_date, a.end_date);
  /** Grid column 1 holds the name, so day 1 is column 2. Leave that goes past the month is cut at its edge. */
  protected column = (a: Absence) => {
    const from = a.start_date < this.days()[0] ? 1 : this.number(a.start_date);
    const to = a.end_date > this.days().at(-1)! ? this.days().length : this.number(a.end_date);
    return `${from + 1} / ${to + 2}`;
  };
  /** Bars of one or two days are too narrow for a label. The tooltip and screen readers still have it. */
  protected short = (a: Absence) => {
    const [from, to] = this.column(a).split(' / ').map(Number);
    return to - from < 4;
  };
  protected readonly departmentOptions = computed(() => [
    { value: '', label: 'All departments' },
    ...this.departments().map((d) => ({ value: d, label: d })),
  ]);
  /** 0 goes back to this month. */
  protected move(step: number) {
    if (!step) return this.month.set(this.now.slice(0, 7));
    const [y, m] = this.month().split('-').map(Number);
    this.month.set(new Date(Date.UTC(y, m - 1 + step, 1)).toISOString().slice(0, 7));
  }
}
