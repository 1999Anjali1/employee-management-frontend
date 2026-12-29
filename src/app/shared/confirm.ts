import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Button } from './button';
import { Dialog } from './dialog';

/** "Are you sure?" with a clear verb on the button. */
@Component({
  selector: 'app-confirm',
  imports: [Button, Dialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog [heading]="heading()" (closed)="cancelled.emit()">
      <p class="text-muted"><ng-content /></p>
      <div class="mt-6 flex justify-end gap-2.5">
        <button appButton type="button" (click)="cancelled.emit()">{{ cancelText() }}</button>
        <button
          appButton
          type="button"
          [variant]="danger() ? 'danger' : 'primary'"
          (click)="confirmed.emit()"
        >
          {{ confirmText() }}
        </button>
      </div>
    </app-dialog>
  `,
})
export class Confirm {
  readonly heading = input.required<string>();
  readonly confirmText = input.required<string>();
  readonly cancelText = input('Cancel');
  readonly danger = input(true);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
