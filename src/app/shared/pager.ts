import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { Button } from './button';

@Component({
  selector: 'app-pager',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() > pageSize()) {
      <nav
        class="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted"
        aria-label="Pages"
      >
        <span>Showing {{ first() }}–{{ last() }} of {{ total() }}</span>
        <span class="flex gap-2">
          <button
            appButton
            size="sm"
            type="button"
            [disabled]="page() === 1"
            (click)="page.set(page() - 1)"
          >
            Previous
          </button>
          <button
            appButton
            size="sm"
            type="button"
            [disabled]="last() >= total()"
            (click)="page.set(page() + 1)"
          >
            Next
          </button>
        </span>
      </nav>
    }
  `,
})
export class Pager {
  readonly page = model.required<number>();
  readonly total = input.required<number>();
  readonly pageSize = input(10);
  protected readonly first = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly last = computed(() => Math.min(this.page() * this.pageSize(), this.total()));
}
