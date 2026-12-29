import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { loader } from '../core/loader';
import { LeavePreview, LeaveRequest, LeaveType } from '../core/models';
import { Session } from '../core/session';
import { LeaveActions } from './leave-actions';
import { LeaveBalances } from './leave-balances';
import {
  Avatar,
  Button,
  Card,
  Confirm,
  DatePicker,
  DaysPipe,
  Dialog,
  FormField,
  Input,
  PageHeader,
  Pager,
  RangePipe,
  Select,
  State,
  Status,
  Tabs,
  Toast,
} from '../shared';

@Component({
  selector: 'app-leave',
  imports: [
    ReactiveFormsModule,
    LeaveActions,
    LeaveBalances,
    Avatar,
    Button,
    Card,
    Confirm,
    DatePicker,
    Dialog,
    FormField,
    Input,
    PageHeader,
    Pager,
    Select,
    State,
    Status,
    Tabs,
    DaysPipe,
    RangePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header heading="Leave"
      ><button appButton variant="primary" icon="heroPlus" type="button" (click)="start()">
        Request leave
      </button></app-page-header
    >
    @if (session.canDecide()) {
      <app-tabs label="Leave lists" [tabs]="tabs()" [active]="scope()" />
    }

    @if (scope() === 'mine') {
      <app-card class="mb-6" heading="Your balance this year">
        @if (balances.data(); as list) {
          <app-leave-balances [balances]="list" />
        } @else {
          <app-state
            [loading]="balances.loading()"
            [error]="balances.error()"
            (retry)="balances.reload()"
          />
        }
      </app-card>
    } @else {
      <div class="mb-4 w-full sm:w-52">
        <app-select
          label="Status"
          [options]="statuses"
          [value]="status()"
          (valueChange)="status.set($event); page.set(1)"
        />
      </div>
    }

    <app-card>
      @if (list.data(); as data) {
        <ul class="divide-y divide-line transition-opacity" [class.opacity-60]="list.loading()">
          @for (r of data.items; track r.id) {
            <li class="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
              @if (scope() === 'team') {
                <app-avatar [name]="r.employee_name" />
              }
              <div class="min-w-52 flex-1">
                <p class="font-medium">{{ scope() === 'team' ? r.employee_name : r.type_name }}</p>
                <p class="text-sm text-muted">
                  {{ scope() === 'team' ? r.type_name + ', ' : '' }}{{ r | range }} ({{
                    r.days | days
                  }})
                </p>
                @if (r.reason) {
                  <p class="mt-1 text-sm">{{ r.reason }}</p>
                }
                @if (r.decision_note) {
                  <p class="mt-1.5 rounded-lg bg-canvas px-3 py-2 text-sm">
                    {{ r.decided_by_name }}: {{ r.decision_note }}
                  </p>
                }
              </div>
              <app-status [value]="r.status" />
              @if (r.can_decide) {
                <app-leave-actions [request]="r" />
              }
              @if (r.can_cancel) {
                <button appButton size="sm" type="button" (click)="cancelling.set(r)">
                  Cancel leave
                </button>
              }
            </li>
          } @empty {
            <li>
              <app-state
                icon="heroSun"
                [empty]="
                  scope() === 'mine' ? 'You have not requested any leave yet.' : 'No requests here.'
                "
              />
            </li>
          }
        </ul>
        <app-pager [(page)]="page" [total]="data.total" />
      } @else {
        <app-state [loading]="list.loading()" [error]="list.error()" (retry)="list.reload()" />
      }
    </app-card>

    @if (cancelling(); as r) {
      <app-confirm
        heading="Cancel this leave?"
        confirmText="Cancel leave"
        cancelText="Keep it"
        (cancelled)="cancelling.set(null)"
        (confirmed)="cancel(r)"
        >{{ r.type_name }}, {{ r | range }}. The days go back to your balance.</app-confirm
      >
    }
    @if (creating()) {
      <app-dialog heading="Request leave" (closed)="close()">
        <form [formGroup]="form" (ngSubmit)="send()" class="space-y-5">
          <app-field label="Type" name="type"
            ><app-select [options]="types()" formControlName="type"
          /></app-field>
          <div class="grid gap-4 sm:grid-cols-2">
            <app-field label="First day" name="from"
              ><app-date-picker formControlName="start_date"
            /></app-field>
            <app-field label="Last day" name="to"
              ><app-date-picker [min]="form.value.start_date ?? ''" formControlName="end_date"
            /></app-field>
          </div>
          <div aria-live="polite">
            @if (check()?.error; as message) {
              <p class="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm text-bad">{{ message }}</p>
            } @else if (check()?.preview; as p) {
              <p class="rounded-lg bg-good-soft px-3.5 py-2.5 text-sm text-good">
                <strong>{{ p.days }} working {{ p.days === 1 ? 'day' : 'days' }}.</strong>
                {{
                  p.remaining_after === null
                    ? ''
                    : 'After this you have ' +
                      p.remaining_after +
                      ' days left for ' +
                      form.value.start_date?.slice(0, 4) +
                      '.'
                }}
              </p>
            } @else {
              <p class="rounded-lg bg-canvas px-3.5 py-2.5 text-sm text-muted">
                Choose both days. Friday and Saturday are not counted.
              </p>
            }
          </div>
          <app-field label="Reason" name="reason" [optional]="true" [error]="sendError()">
            <textarea appInput rows="2" maxlength="300" formControlName="reason"></textarea>
          </app-field>
          <div class="flex justify-end gap-2.5">
            <button appButton type="button" (click)="close()">Cancel</button
            ><button appButton variant="primary" [loading]="busy()" [disabled]="!check()?.preview">
              Send request
            </button>
          </div>
        </form>
      </app-dialog>
    }
  `,
})
export class Leave {
  readonly tab = input<string>();
  readonly new = input<string>();
  private readonly api = inject(Api);
  private readonly changes = inject(Changes);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  protected readonly session = inject(Session);
  protected readonly scope = computed(() =>
    this.tab() === 'team' && this.session.canDecide() ? 'team' : 'mine',
  );
  protected readonly page = signal(1);
  protected readonly list = loader(
    () => (
      this.changes.leave(),
      this.api.leave({
        scope: this.scope(),
        status: this.scope() === 'team' ? this.status() : '',
        page: this.page(),
      })
    ),
  );
  protected readonly balances = loader(() => (this.changes.leave(), this.api.balances()));
  protected readonly status = signal('');
  protected readonly statuses = [
    { value: '', label: 'All requests' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'cancelled', label: 'Cancelled' },
  ];
  protected readonly tabs = computed(() => [
    { id: 'mine', label: 'My leave' },
    {
      id: 'team',
      label: this.session.isAdmin() ? 'All requests' : 'Team requests',
      query: { tab: 'team' },
    },
  ]);
  protected readonly types = computed(() =>
    (this.balances.data() ?? []).map((b) => ({
      value: b.code,
      label: b.name,
      hint: b.entitled === null ? 'No yearly limit' : `${b.entitled} days a year`,
    })),
  );
  protected readonly creating = signal(false);
  protected readonly cancelling = signal<LeaveRequest | null>(null);
  protected readonly busy = signal(false);
  protected readonly sendError = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    type: 'annual' as LeaveType,
    start_date: '',
    end_date: '',
    reason: '',
  });

  /** The server checks the dates while the user is still choosing, with the same rules as the real request. */
  protected readonly check = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      debounceTime(200),
      switchMap(() => {
        const v = this.form.getRawValue();
        const nothing: { preview?: LeavePreview; error?: string } = {};
        if (!v.start_date || !v.end_date) return of(nothing);
        return this.api.previewLeave(v).pipe(
          map((preview) => ({ preview, error: undefined })),
          catchError((err: Error) => of({ preview: undefined, error: err.message })),
        );
      }),
    ),
  );

  constructor() {
    this.form.controls.start_date.valueChanges.pipe(takeUntilDestroyed()).subscribe((start) => {
      const end = this.form.controls.end_date;
      if (start && (!end.value || end.value < start)) end.setValue(start);
    });
    effect(() => {
      this.scope();
      this.page.set(1);
    });
    effect(() => {
      if (this.new()) this.start();
    });
  }

  protected start() {
    this.form.reset({ type: 'annual', start_date: '', end_date: '', reason: '' });
    this.sendError.set('');
    this.creating.set(true);
  }
  protected close() {
    this.creating.set(false);
    if (this.new()) this.router.navigate(['/leave'], { replaceUrl: true });
  }
  protected send() {
    if (!this.check()?.preview) return;
    this.busy.set(true);
    this.sendError.set('');
    this.api.requestLeave(this.form.getRawValue()).subscribe({
      next: () => {
        this.busy.set(false);
        this.close();
        this.changes.leaveChanged();
        this.toast.show('Your request was sent.');
      },
      error: (err: Error) => {
        this.busy.set(false);
        this.sendError.set(err.message);
      },
    });
  }
  protected cancel(r: LeaveRequest) {
    this.cancelling.set(null);
    this.api.cancelLeave(r.id).subscribe({
      next: () => {
        this.changes.leaveChanged();
        this.toast.show('Your leave was cancelled.');
      },
      error: this.toast.error,
    });
  }
}
