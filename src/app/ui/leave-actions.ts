import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { LeaveRequest } from '../core/models';
import { Dialog } from './dialog';
import { Toast } from './toasts';

/** Approve and Reject buttons, used on Home and on the Leave page. */
@Component({
  selector: 'app-leave-actions',
  imports: [Dialog, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex gap-2">
      <button
        type="button"
        class="btn btn-small"
        [attr.aria-label]="'Approve leave for ' + request().employee_name"
        [disabled]="busy()"
        (click)="decide(true)"
      >
        Approve
      </button>
      <button
        type="button"
        class="btn btn-bad btn-small"
        [attr.aria-label]="'Reject leave for ' + request().employee_name"
        [disabled]="busy()"
        (click)="rejecting.set(true)"
      >
        Reject
      </button>
    </div>
    @if (rejecting()) {
      <app-dialog
        [heading]="'Reject leave for ' + request().employee_name + '?'"
        (closed)="rejecting.set(false)"
      >
        <form (ngSubmit)="decide(false)">
          <label class="label" [for]="'note-' + request().id"
            >Reason (the employee will see this)</label
          >
          <textarea
            class="input"
            rows="3"
            maxlength="300"
            name="note"
            [id]="'note-' + request().id"
            [(ngModel)]="note"
          ></textarea>
          <div class="mt-5 flex justify-end gap-2">
            <button type="button" class="btn" (click)="rejecting.set(false)">Keep pending</button>
            <button class="btn btn-main" [disabled]="busy()">Reject</button>
          </div>
        </form>
      </app-dialog>
    }
  `,
})
export class LeaveActions {
  readonly request = input.required<LeaveRequest>();
  private readonly api = inject(Api);
  private readonly changes = inject(Changes);
  private readonly toast = inject(Toast);
  protected readonly busy = signal(false);
  protected readonly rejecting = signal(false);
  protected note = '';

  protected decide(approve: boolean) {
    this.busy.set(true);
    this.api.decideLeave(this.request().id, approve, approve ? '' : this.note).subscribe({
      next: (r) => {
        this.toast.show(`${approve ? 'Approved' : 'Rejected'} leave for ${r.employee_name}.`);
        this.changes.leaveChanged();
      },
      error: (err: Error) => {
        this.busy.set(false);
        this.rejecting.set(false);
        this.toast.error(err);
        this.changes.leaveChanged(); // Someone else may have decided it already.
      },
    });
  }
}
