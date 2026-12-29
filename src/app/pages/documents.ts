import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { loader } from '../core/loader';
import { Session } from '../core/session';
import { State, Status } from '../ui/bits';
import { DayPipe } from '../ui/pipes';

@Component({
  selector: 'app-documents',
  imports: [RouterLink, State, Status, DayPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1>{{ admin() ? 'Documents' : 'Your documents' }}</h1>
        <p class="mt-1 text-muted">
          {{
            admin()
              ? 'Renew before the date passes. Open a person to add or renew a document.'
              : 'Ask HR if a date is wrong.'
          }}
        </p>
      </div>
      @if (admin()) {
        <select
          class="input w-auto"
          aria-label="Show"
          (change)="within.set($any($event.target).value)"
        >
          <option value="90">Expired or within 90 days</option>
          <option value="30">Expired or within 30 days</option>
          <option value="">All documents</option>
        </select>
      }
    </header>
    <section class="card overflow-x-auto">
      @if (list.data()?.length) {
        <table class="table" [class.opacity-60]="list.loading()">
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
                    <a class="link" [routerLink]="['/people', d.employee_id]">{{
                      d.employee_name
                    }}</a>
                    <p class="text-muted max-sm:hidden">{{ d.department }}</p>
                  </td>
                }
                <td>
                  {{ d.type_name }}
                  @if (d.last_four) {
                    <span class="text-muted max-sm:hidden"> ending {{ d.last_four }}</span>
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
          [loading]="list.loading()"
          [error]="list.error()"
          [empty]="admin() ? 'Nothing to renew.' : 'HR has not added any documents for you.'"
          (retry)="list.reload()"
        />
      }
    </section>
  `,
})
export class Documents {
  private readonly api = inject(Api);
  protected readonly admin = inject(Session).isAdmin;
  protected readonly within = signal('90');
  private readonly query = computed(() => (this.admin() ? { within: this.within() } : {}));
  protected readonly list = loader(() => this.api.documents(this.query()));
  protected label(days: number) {
    const n = Math.abs(days);
    const text = `${n} ${n === 1 ? 'day' : 'days'}`;
    return days < 0 ? `Expired ${text} ago` : days === 0 ? 'Expires today' : `${text} left`;
  }
}
