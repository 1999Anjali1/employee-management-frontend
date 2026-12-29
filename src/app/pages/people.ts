import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { debounceTime, distinctUntilChanged, tap } from 'rxjs';
import { Api } from '../core/api';
import { loader } from '../core/loader';
import { Session } from '../core/session';
import { Avatar, Pager, State } from '../ui/bits';
import { DayPipe } from '../ui/pipes';

@Component({
  selector: 'app-people',
  imports: [ReactiveFormsModule, RouterLink, NgIcon, Avatar, Pager, State, DayPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1>People</h1>
      @if (admin()) {
        <div class="flex gap-2">
          <a class="btn" href="/api/employees/export.csv" download
            ><ng-icon name="heroArrowDownTray" class="text-lg" />Export CSV</a
          >
          <a class="btn btn-main" routerLink="/people/new"
            ><ng-icon name="heroPlus" class="text-lg" />Add employee</a
          >
        </div>
      }
    </header>

    <div class="mb-4 flex flex-wrap gap-3">
      <div class="relative min-w-56 flex-1">
        <ng-icon
          name="heroMagnifyingGlass"
          class="absolute top-1/2 left-3 -translate-y-1/2 text-lg text-muted"
        />
        <input
          class="input pl-10"
          type="search"
          aria-label="Search by name, email or job title"
          placeholder="Search by name, email or job title"
          [formControl]="search"
        />
      </div>
      <select
        class="input w-auto"
        aria-label="Department"
        (change)="department.set($any($event.target).value); page.set(1)"
      >
        <option value="">All departments</option>
        @for (d of departments(); track d) {
          <option>{{ d }}</option>
        }
      </select>
      <select
        class="input w-auto"
        aria-label="Sort by"
        (change)="sort.set($any($event.target).value); page.set(1)"
      >
        <option value="name">Name</option>
        <option value="department">Department</option>
        <option value="hire_date">Newest first</option>
      </select>
      @if (admin()) {
        <select
          class="input w-auto"
          aria-label="Status"
          (change)="status.set($any($event.target).value); page.set(1)"
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      }
    </div>

    <div class="card overflow-hidden">
      @if (list.data(); as data) {
        @if (data.items.length) {
          <table class="table" [class.opacity-60]="list.loading()">
            <thead class="max-md:sr-only">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Job title</th>
                <th scope="col">Manager</th>
                <th scope="col">Joined</th>
              </tr>
            </thead>
            <tbody>
              @for (e of data.items; track e.id) {
                <tr
                  class="relative hover:bg-canvas max-md:block max-md:border-b max-md:border-line"
                >
                  <td class="max-md:block max-md:border-0 max-md:pb-0">
                    <div class="flex items-center gap-3">
                      <app-avatar [name]="e.first_name + ' ' + e.last_name" />
                      <div>
                        <a
                          class="font-medium after:absolute after:inset-0"
                          [routerLink]="['/people', e.id]"
                          >{{ e.first_name }} {{ e.last_name }}</a
                        >
                        <p class="text-muted">{{ e.email }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="max-md:block max-md:border-0 max-md:pt-1 max-md:pl-17">
                    {{ e.position }}
                    <p class="text-muted">{{ e.department }}</p>
                  </td>
                  <td class="max-md:hidden">{{ e.manager_name ?? 'None' }}</td>
                  <td class="whitespace-nowrap max-md:hidden">{{ e.hire_date | day }}</td>
                </tr>
              }
            </tbody>
          </table>
          <app-pager [(page)]="page" [total]="data.total" />
        } @else {
          <app-state empty="Nobody matches. Try fewer letters or another department." />
        }
      } @else {
        <app-state [loading]="list.loading()" [error]="list.error()" (retry)="list.reload()" />
      }
    </div>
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
