import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { debounceTime, distinctUntilChanged, tap } from 'rxjs';
import { Api } from '../core/api';
import { loader } from '../core/loader';
import { Session } from '../core/session';
import {
  Avatar,
  Button,
  Card,
  DayPipe,
  PageHeader,
  Pager,
  Search,
  Select,
  State,
  Table,
} from '../shared';

@Component({
  selector: 'app-people',
  imports: [
    RouterLink,
    NgIcon,
    Avatar,
    Button,
    Card,
    PageHeader,
    Pager,
    Search,
    Select,
    State,
    Table,
    DayPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      heading="People"
      [text]="list.data() ? list.data()!.total + (filtered() ? ' found' : ' people') : ''"
    >
      @if (admin()) {
        <a appButton icon="heroArrowDownTray" href="/api/employees/export.csv" download
          >Export CSV</a
        >
        <a appButton variant="primary" icon="heroUserPlus" routerLink="/people/new">Add employee</a>
      }
    </app-page-header>

    <div class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-[1fr_13rem_12.5rem_auto]">
      <app-search
        class="max-lg:col-span-2"
        label="Search by name, email or job title"
        [control]="search"
      />
      <app-select
        label="Department"
        placeholder="All departments"
        [options]="departmentOptions()"
        [value]="department()"
        (valueChange)="department.set($event); page.set(1)"
      />
      <app-select
        label="Sort by"
        [options]="sorts"
        [value]="sort()"
        (valueChange)="sort.set($event); page.set(1)"
      />
      @if (admin()) {
        <app-select
          class="lg:w-36"
          label="Status"
          [options]="states"
          [value]="status()"
          (valueChange)="status.set($event); page.set(1)"
        />
      }
    </div>

    <app-card>
      @if (list.data(); as data) {
        @if (data.items.length) {
          <table appTable class="transition-opacity" [class.opacity-60]="list.loading()">
            <thead class="max-md:sr-only">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Job title</th>
                <th scope="col">Manager</th>
                <th scope="col">Joined</th>
                <th scope="col"><span class="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              @for (e of data.items; track e.id) {
                <tr
                  class="relative max-md:flex max-md:items-center max-md:border-t max-md:border-line"
                >
                  <td class="max-md:flex-1 max-md:border-0!">
                    <div class="flex items-center gap-3.5">
                      <app-avatar [name]="e.first_name + ' ' + e.last_name" />
                      <div class="min-w-0">
                        <a
                          class="font-medium after:absolute after:inset-0"
                          [routerLink]="['/people', e.id]"
                          >{{ e.first_name }} {{ e.last_name }}</a
                        >
                        <p class="text-muted max-md:hidden">{{ e.email }}</p>
                        <p class="text-muted md:hidden">{{ e.position }}, {{ e.department }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="max-md:hidden">
                    {{ e.position }}
                    <p class="text-muted">{{ e.department }}</p>
                  </td>
                  <td class="max-md:hidden">{{ e.manager_name ?? 'None' }}</td>
                  <td class="whitespace-nowrap max-md:hidden">{{ e.hire_date | day }}</td>
                  <td class="w-10 text-right max-md:border-0!">
                    <ng-icon name="heroChevronRight" class="text-muted" />
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <app-pager [(page)]="page" [total]="data.total" />
        } @else {
          <app-state icon="heroUsers" empty="Nobody matches these filters."
            ><button appButton size="sm" type="button" (click)="clear()">
              Clear filters
            </button></app-state
          >
        }
      } @else {
        <app-state [loading]="list.loading()" [error]="list.error()" (retry)="list.reload()" />
      }
    </app-card>
  `,
})
export class People {
  private readonly api = inject(Api);
  protected readonly admin = inject(Session).isAdmin;
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.search.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      tap(() => this.page.set(1)),
    ),
    { initialValue: '' },
  );
  protected readonly department = signal('');
  protected readonly sort = signal('name');
  protected readonly status = signal('active');
  protected readonly page = signal(1);
  protected readonly departments = toSignal(this.api.departments(), {
    initialValue: [] as string[],
  });
  protected readonly departmentOptions = computed(() => [
    { value: '', label: 'All departments' },
    ...this.departments().map((d) => ({ value: d, label: d })),
  ]);
  protected readonly sorts = [
    { value: 'name', label: 'Sort by name' },
    { value: 'department', label: 'Sort by department' },
    { value: 'hire_date', label: 'Newest first' },
  ];
  protected readonly states = [
    { value: 'active', label: 'Active' },
    { value: 'archived', label: 'Archived' },
  ];
  protected readonly filtered = computed(
    () => !!(this.q() || this.department() || this.status() !== 'active'),
  );
  protected clear() {
    this.search.setValue('');
    this.department.set('');
    this.status.set('active');
    this.page.set(1);
  }
  protected readonly list = loader(() =>
    this.api.employees({
      q: this.q(),
      department: this.department(),
      sort: this.sort(),
      status: this.status(),
      page: this.page(),
    }),
  );
}
