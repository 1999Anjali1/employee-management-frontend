import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Api } from '../core/api';
import { loader } from '../core/loader';
import { AuditEntry } from '../core/models';
import { Avatar, Pager, State } from '../ui/bits';

const LABELS: Record<string, string> = {
  first_name: 'First name',
  last_name: 'Last name',
  email: 'Email',
  phone: 'Phone',
  department: 'Department',
  position: 'Job title',
  salary: 'Salary',
  hire_date: 'Joined',
  manager_id: 'Manager',
  role: 'Role',
};

@Component({
  selector: 'app-activity',
  imports: [Avatar, Pager, State, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1>Activity</h1>
        <p class="mt-1 text-muted">Who changed what, and when. Entries cannot be edited.</p>
      </div>
      <select
        class="input w-auto"
        aria-label="Show"
        (change)="entity.set($any($event.target).value); page.set(1)"
      >
        <option value="">Everything</option>
        <option value="employee">Employees</option>
        <option value="leave">Leave</option>
        <option value="document">Documents</option>
        <option value="account">Accounts</option>
      </select>
    </header>
    <section class="card">
      @if (list.data()?.items?.length) {
        <ul class="divide-y divide-line" [class.opacity-60]="list.loading()">
          @for (a of list.data()!.items; track a.id) {
            <li class="flex gap-3.5 px-5 py-3.5 text-sm">
              <app-avatar [name]="a.actor_name" />
              <div class="flex-1">
                <p>{{ a.summary }}</p>
                <p class="text-muted">
                  {{ a.actor_name }}, {{ a.created_at | date: 'd MMM y, HH:mm' }}
                </p>
                @for (c of changes(a); track c.label) {
                  <p class="mt-1 text-muted">{{ c.label }}: {{ c.text }}</p>
                }
              </div>
            </li>
          }
        </ul>
        <app-pager [(page)]="page" [total]="list.data()!.total" />
      } @else {
        <app-state
          [loading]="list.loading()"
          [error]="list.error()"
          empty="No activity yet."
          (retry)="list.reload()"
        />
      }
    </section>
  `,
})
export class Activity {
  private readonly api = inject(Api);
  protected readonly entity = signal('');
  protected readonly page = signal(1);
  protected readonly list = loader(() =>
    this.api.audit({ entity: this.entity(), page: this.page() }),
  );
  protected changes = (a: AuditEntry) =>
    Object.entries(a.changes ?? {}).map(([field, { from, to }]) => ({
      label: LABELS[field] ?? field,
      text:
        from === 'hidden' || field === 'manager_id'
          ? 'changed'
          : `${from ?? 'empty'} → ${to ?? 'empty'}`,
    }));
}
