import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { loader } from '../core/loader';
import { LeavePreview, LeaveRequest, LeaveType } from '../core/models';
import { Session } from '../core/session';
import { Pager, State, Status } from '../ui/bits';
import { Dialog } from '../ui/dialog';
import { LeaveActions } from '../ui/leave-actions';
import { DaysPipe, RangePipe } from '../ui/pipes';
import { Toast } from '../ui/toasts';

@Component({
  selector: 'app-leave',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Pager,
    State,
    Status,
    Dialog,
    LeaveActions,
    DaysPipe,
    RangePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1>Leave</h1>
      <button type="button" class="btn btn-main" (click)="start()">Request leave</button>
    </header>

    @if (session.canDecide()) {
      <nav class="mb-5 flex gap-6 border-b border-line" aria-label="Leave lists">
        @for (
          t of [
            { id: 'mine', name: 'My leave' },
            { id: 'team', name: session.isAdmin() ? 'All requests' : 'Team requests' },
          ];
          track t.id
        ) {
          <a
            routerLink="/leave"
            [queryParams]="t.id === 'team' ? { tab: 'team' } : {}"
            class="-mb-px border-b-2 py-2.5 text-sm font-medium"
            [attr.aria-current]="scope() === t.id ? 'page' : null"
            [class]="
              scope() === t.id
                ? 'border-brand text-brand'
                : 'border-transparent text-muted hover:text-ink'
            "
            >{{ t.name }}</a
          >
        }
      </nav>
    }

    @if (scope() === 'mine') {
      <dl class="card mb-5 grid grid-cols-2 gap-5 p-5 sm:grid-cols-4">
        @for (b of balances.data(); track b.code) {
          <div>
            <dt class="text-sm text-muted">{{ b.name }}</dt>
            <dd>
              <span class="text-2xl font-semibold tabular-nums">{{ b.remaining ?? b.used }}</span>
              <span class="ml-1 text-sm text-muted">{{
                b.entitled === null ? 'days used' : 'of ' + b.entitled + ' left'
              }}</span>
              @if (b.pending) {
                <span class="block text-sm text-warn">{{ b.pending }} pending</span>
              }
            </dd>
          </div>
        }
      </dl>
    }

    <section class="card">
      @if (list.data(); as data) {
        <ul class="divide-y divide-line" [class.opacity-60]="list.loading()">
          @for (r of data.items; track r.id) {
            <li class="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
              <div class="min-w-56 flex-1">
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
                  <p class="mt-1 text-sm text-muted">
                    {{ r.decided_by_name }}: {{ r.decision_note }}
                  </p>
                }
              </div>
              <app-status [value]="r.status" />
              @if (r.can_decide) {
                <app-leave-actions [request]="r" />
              }
              @if (r.can_cancel) {
                <button type="button" class="btn btn-small" (click)="cancelling.set(r)">
                  Cancel leave
                </button>
              }
            </li>
          } @empty {
            <li>
              <app-state
                [empty]="
                  scope() === 'mine'
                    ? 'You have not requested any leave yet.'
                    : 'No requests from your team.'
                "
              />
            </li>
          }
        </ul>
        <app-pager [(page)]="page" [total]="data.total" />
      } @else {
        <app-state [loading]="list.loading()" [error]="list.error()" (retry)="list.reload()" />
      }
    </section>

    @if (cancelling(); as r) {
      <app-dialog heading="Cancel this leave?" (closed)="cancelling.set(null)">
        <p class="text-muted">
          {{ r.type_name }}, {{ r | range }}. The days go back to your balance.
        </p>
        <div class="mt-6 flex justify-end gap-2">
          <button type="button" class="btn" (click)="cancelling.set(null)">Keep it</button
          ><button type="button" class="btn btn-main" (click)="cancel(r)">Cancel leave</button>
        </div>
      </app-dialog>
    }
    @if (creating()) {
      <app-dialog heading="Request leave" (closed)="close()">
        <form [formGroup]="form" (ngSubmit)="send()" class="space-y-4">
          <div>
            <label class="label" for="type">Type</label
            ><select id="type" class="input" formControlName="type">
              @for (b of balances.data(); track b.code) {
                <option [value]="b.code">{{ b.name }}</option>
              }
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="from">First day</label
              ><input id="from" type="date" class="input" formControlName="start_date" />
            </div>
            <div>
              <label class="label" for="to">Last day</label
              ><input
                id="to"
                type="date"
                class="input"
                [min]="form.value.start_date ?? ''"
                formControlName="end_date"
              />
            </div>
          </div>
          <div aria-live="polite" class="min-h-10">
            @if (check(); as c) {
              @if (c.error) {
                <p class="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{{ c.error }}</p>
              } @else if (c.preview) {
                <p class="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand-dark">
                  {{ c.preview.days }} working {{ c.preview.days === 1 ? 'day' : 'days' }}.
                  {{
                    c.preview.remaining_after === null
                      ? ''
                      : 'After this you have ' +
                        c.preview.remaining_after +
                        ' days left for ' +
                        form.value.start_date?.slice(0, 4) +
                        '.'
                  }}
                </p>
              } @else {
                <p class="text-sm text-muted">Friday and Saturday are not counted.</p>
              }
            }
          </div>
          <div>
            <label class="label" for="reason">Reason (optional)</label
            ><textarea
              id="reason"
              class="input"
              rows="2"
              maxlength="300"
              formControlName="reason"
            ></textarea>
          </div>
          @if (sendError()) {
            <p class="field-error" role="alert">{{ sendError() }}</p>
          }
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" class="btn" (click)="close()">Cancel</button
            ><button class="btn btn-main" [disabled]="busy() || !check()?.preview">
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
    () => (this.changes.leave(), this.api.leave({ scope: this.scope(), page: this.page() })),
  );
  protected readonly balances = loader(() => (this.changes.leave(), this.api.balances()));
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
