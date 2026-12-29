import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { loader } from '../core/loader';
import { Session } from '../core/session';
import { Avatar, Card, DayPipe, PageHeader, Select, State, Status, Table } from '../shared';

@Component({
  selector: 'app-documents',
  imports: [RouterLink, Avatar, Card, PageHeader, Select, State, Status, Table, DayPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      [heading]="admin() ? 'Documents' : 'Your documents'"
      [text]="
        admin()
          ? 'Renew before the date passes. Open a person to add or renew a document.'
          : 'Ask HR if a date is wrong.'
      "
    >
      @if (admin()) {
        <app-select
          class="w-64 max-sm:w-full"
          label="Show"
          [options]="periods"
          [(value)]="within"
        />
      }
    </app-page-header>
    <app-card>
      @if (list.data()?.length) {
        <table appTable class="transition-opacity" [class.opacity-60]="list.loading()">
          <thead>
            <tr>
              @if (admin()) {
                <th scope="col">Employee</th>
              }
              <th scope="col">Document</th>
              <th scope="col" class="max-sm:hidden">Expires</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            @for (d of list.data(); track d.id) {
              <tr>
                @if (admin()) {
                  <td>
                    <span class="flex items-center gap-3.5"
                      ><app-avatar class="max-sm:hidden!" [name]="d.employee_name" /><span
                        ><a
                          class="font-medium hover:text-brand hover:underline"
                          [routerLink]="['/people', d.employee_id]"
                          >{{ d.employee_name }}</a
                        ><span class="block text-muted max-sm:hidden">{{
                          d.department
                        }}</span></span
                      ></span
                    >
                  </td>
                }
                <td>
                  {{ d.type_name }}
                  @if (d.last_four) {
                    <span class="block text-muted max-sm:hidden">ending {{ d.last_four }}</span>
                  }
                </td>
                <td class="whitespace-nowrap max-sm:hidden">{{ d.expiry_date | day }}</td>
                <td><app-status [value]="d.status" [text]="label(d.days_left)" /></td>
              </tr>
            }
          </tbody>
        </table>
      } @else {
        <app-state
          icon="heroDocumentText"
          [loading]="list.loading()"
          [error]="list.error()"
          [empty]="admin() ? 'Nothing to renew.' : 'HR has not added any documents for you.'"
          (retry)="list.reload()"
        />
      }
    </app-card>
  `,
})
export class Documents {
  private readonly api = inject(Api);
  protected readonly admin = inject(Session).isAdmin;
  protected readonly within = signal('90');
  protected readonly periods = [
    { value: '30', label: 'Expired or within 30 days' },
    { value: '90', label: 'Expired or within 90 days' },
    { value: '', label: 'All documents' },
  ];
  private readonly query = computed(() => (this.admin() ? { within: this.within() } : {}));
  protected readonly list = loader(() => this.api.documents(this.query()));
  protected label(days: number) {
    const n = Math.abs(days);
    const text = `${n} ${n === 1 ? 'day' : 'days'}`;
    return days < 0 ? `Expired ${text} ago` : days === 0 ? 'Expires today' : `${text} left`;
  }
}
