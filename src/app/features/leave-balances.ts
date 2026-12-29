import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LeaveBalance } from '../core/models';
import { DaysPipe } from '../shared';

/** Days left for each kind of leave, with a bar that empties. */
@Component({
  selector: 'app-leave-balances',
  imports: [DaysPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl class="grid grid-cols-2 gap-x-6 gap-y-5 p-5 lg:grid-cols-4">
      @for (b of balances(); track b.code) {
        <div>
          <dt class="text-sm text-muted">{{ b.name }}</dt>
          <dd>
            @if (b.entitled !== null) {
              <span class="text-2xl font-semibold tabular-nums">{{ b.remaining }}</span><span
                class="ml-1.5 text-sm text-muted"
                >of {{ b.entitled }} left</span
              >
              <span class="mt-2 block h-2 overflow-hidden rounded-full bg-line" aria-hidden="true"
                ><span
                  class="block h-full rounded-full bg-brand"
                  [style.width.%]="((b.remaining ?? 0) / b.entitled) * 100"
                ></span
              ></span>
            } @else {
              <span class="text-2xl font-semibold tabular-nums">{{ b.used }}</span><span
                class="ml-1.5 text-sm text-muted"
                >days used</span
              >
            }
            @if (b.pending) {
              <span class="mt-1.5 block text-xs text-warn"
                >{{ b.pending | days }} waiting for approval</span
              >
            }
          </dd>
        </div>
      }
    </dl>
  `,
})
export class LeaveBalances {
  readonly balances = input.required<LeaveBalance[]>();
}
