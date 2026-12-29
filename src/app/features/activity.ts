import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Api } from '../core/api';
import { loader } from '../core/loader';
import { AuditEntry } from '../core/models';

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
import { Avatar, Card, PageHeader, Pager, Select, State } from '../shared';

@Component({
  selector: 'app-activity',
  imports: [DatePipe, Avatar, Card, PageHeader, Pager, Select, State],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      heading="Activity"
      text="Who changed what, and when. Entries cannot be edited."
    >
      <app-select
        class="w-48 max-sm:w-full"
        label="Show"
        [options]="kinds"
        [value]="entity()"
        (valueChange)="entity.set($event); page.set(1)"
      />
    </app-page-header>
    <app-card>
      @if (list.data()?.items?.length) {
        <ul class="divide-y divide-line transition-opacity" [class.opacity-60]="list.loading()">
          @for (a of list.data()!.items; track a.id) {
            <li class="flex gap-4 px-5 py-4 text-sm">
              <app-avatar [name]="a.actor_name" />
              <div class="flex-1">
                <p class="font-medium">{{ a.summary }}</p>
                <p class="text-muted">
                  {{ a.actor_name }}, {{ a.created_at | date: 'd MMM y, HH:mm' }}
                </p>
                @if (a.changes) {
                  <ul class="mt-2 space-y-1 rounded-lg bg-canvas px-3.5 py-2.5">
                    @for (c of changes(a); track c.label) {
                      <li>
                        <span class="text-muted">{{ c.label }}:</span> {{ c.text }}
                      </li>
                    }
                  </ul>
                }
              </div>
            </li>
          }
        </ul>
        <app-pager [(page)]="page" [total]="list.data()!.total" />
      } @else {
        <app-state
          icon="heroClock"
          [loading]="list.loading()"
          [error]="list.error()"
          empty="No activity yet."
          (retry)="list.reload()"
        />
      }
    </app-card>
  `,
})
export class Activity {
  private readonly api = inject(Api);
  protected readonly entity = signal('');
  protected readonly kinds = [
    { value: '', label: 'Everything' },
    { value: 'employee', label: 'Employees' },
    { value: 'leave', label: 'Leave' },
    { value: 'document', label: 'Documents' },
    { value: 'account', label: 'Accounts' },
  ];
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
