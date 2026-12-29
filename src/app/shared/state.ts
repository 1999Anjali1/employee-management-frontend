import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Button } from './button';

/** Loading, error and empty, so every list handles all three in the same way. */
@Component({
  selector: 'app-state',
  imports: [NgIcon, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      @if (error()) {
        <div class="flex flex-col items-center gap-4 px-5 py-10 text-center text-sm">
          <ng-icon name="heroExclamationTriangle" class="text-3xl text-bad" />
          <p>{{ error() }}</p>
          <button appButton size="sm" type="button" (click)="retry.emit()">Try again</button>
        </div>
      } @else if (loading()) {
        <span class="sr-only">Loading</span>
        <div class="animate-pulse divide-y divide-line" aria-hidden="true">
          @for (row of [70, 50, 60]; track row) {
            <div class="flex items-center gap-4 px-5 py-4">
              <span class="size-10 rounded-full bg-line"></span>
              <span class="flex-1 space-y-2"
                ><span class="block h-3 rounded bg-line" [style.width.%]="row"></span
                ><span class="block h-3 w-1/3 rounded bg-canvas"></span
              ></span>
            </div>
          }
        </div>
      } @else {
        <div class="flex flex-col items-center gap-3 px-5 py-10 text-center text-sm text-muted">
          <ng-icon [name]="icon()" class="text-3xl text-field" />
          <p>{{ empty() }}</p>
          <ng-content />
        </div>
      }
    </div>
  `,
})
export class State {
  readonly loading = input(false);
  readonly error = input('');
  readonly empty = input('Nothing here yet.');
  readonly icon = input('heroInbox');
  readonly retry = output<void>();
}
