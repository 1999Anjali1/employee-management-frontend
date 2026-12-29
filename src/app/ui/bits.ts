import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-dark',
    '[class]': 'size()',
    'aria-hidden': 'true',
  },
  template: `{{ initials() }}`,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input('size-9 text-xs');
  protected readonly initials = computed(() =>
    this.name()
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );
}

const TONES: Record<string, string> = {
  pending: 'bg-warn-soft text-warn',
  approved: 'bg-good-soft text-good',
  rejected: 'bg-bad-soft text-bad',
  cancelled: 'bg-canvas text-muted',
  expired: 'bg-bad-soft text-bad',
  urgent: 'bg-bad-soft text-bad',
  soon: 'bg-warn-soft text-warn',
  valid: 'bg-good-soft text-good',
};
@Component({
  selector: 'app-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="tone()">{{ label() }}</span>`,
})
export class Status {
  readonly value = input.required<string>();
  readonly text = input('');
  protected readonly tone = computed(() => TONES[this.value()] ?? 'bg-canvas text-muted');
  protected readonly label = computed(
    () => this.text() || this.value()[0].toUpperCase() + this.value().slice(1),
  );
}

/** Loading, error and empty states, so every list handles all three the same way. */
@Component({
  selector: 'app-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-5 py-10 text-center text-sm text-muted" role="status">
      @if (error()) {
        <p class="mb-3 text-bad">{{ error() }}</p>
        <button type="button" class="btn btn-small" (click)="retry.emit()">Try again</button>
      } @else if (loading()) {
        Loading…
      } @else {
        {{ empty() }}
      }
    </div>
  `,
})
export class State {
  readonly loading = input(false);
  readonly error = input('');
  readonly empty = input('Nothing here yet.');
  readonly retry = output<void>();
}

@Component({
  selector: 'app-pager',
  imports: [NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() > pageSize()) {
      <nav
        class="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted"
        aria-label="Pages"
      >
        <span>{{ first() }}–{{ last() }} of {{ total() }}</span>
        <span class="flex gap-1">
          <button
            type="button"
            class="btn btn-small"
            aria-label="Previous page"
            [disabled]="page() === 1"
            (click)="page.set(page() - 1)"
          >
            <ng-icon name="heroChevronLeft" />
          </button>
          <button
            type="button"
            class="btn btn-small"
            aria-label="Next page"
            [disabled]="last() >= total()"
            (click)="page.set(page() + 1)"
          >
            <ng-icon name="heroChevronRight" />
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
