import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api';
import { Changes } from '../core/changes';
import { LeaveRequest } from '../core/models';

/** Approve and Reject buttons, used on Home and on the Leave page. */ import {
  Button,
  Dialog,
  FormField,
  Input,
  Toast,
} from '../shared';

@Component({
  selector: 'app-leave-actions',
  imports: [FormsModule, Button, Dialog, FormField, Input],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex gap-2">
      <button
        appButton
        variant="success"
        size="sm"
        icon="heroCheck"
        type="button"
        [attr.aria-label]="'Approve leave for ' + request().employee_name"
        [disabled]="busy()"
        (click)="decide(true)"
      >
        Approve
      </button>
      <button
        appButton
        variant="danger-soft"
        size="sm"
        icon="heroXMark"
        type="button"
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
          <app-field
            label="Reason"
            [name]="'note-' + request().id"
            hint="The employee will see this."
          >
            <textarea appInput rows="3" maxlength="300" name="note" [(ngModel)]="note"></textarea>
          </app-field>
          <div class="mt-6 flex justify-end gap-2.5">
            <button appButton type="button" (click)="rejecting.set(false)">Keep pending</button>
            <button appButton variant="danger" [loading]="busy()">Reject leave</button>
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
