import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const GOOD = 'bg-good-soft text-good';
const WARN = 'bg-warn-soft text-warn';
const BAD = 'bg-bad-soft text-bad';
const TONES: Record<string, string> = {
  pending: WARN,
  approved: GOOD,
  rejected: BAD,
  expired: BAD,
  urgent: BAD,
  soon: WARN,
  valid: GOOD,
};

@Component({
  selector: 'app-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
    [class]="tone()"
    ><span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>{{ label() }}</span
  >`,
})
export class Status {
  readonly value = input.required<string>();
  readonly text = input('');
  protected readonly tone = computed(() => TONES[this.value()] ?? 'bg-canvas text-muted');
  protected readonly label = computed(
    () => this.text() || this.value()[0].toUpperCase() + this.value().slice(1),
  );
}
