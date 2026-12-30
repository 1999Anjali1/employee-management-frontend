import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';

const VARIANTS = {
  primary: 'bg-brand text-white shadow-card hover:bg-brand-dark',
  secondary: 'border border-line bg-white text-ink shadow-card hover:border-field hover:bg-canvas',
  soft: 'bg-brand-soft text-brand-dark hover:bg-brand hover:text-white',
  success: 'bg-good-soft text-good hover:bg-good hover:text-white',
  danger: 'bg-bad text-white hover:bg-bad-dark',
  'danger-soft': 'bg-bad-soft text-bad hover:bg-bad hover:text-white',
  ghost: 'text-muted hover:bg-canvas hover:text-ink',
};
const SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4.5 text-sm',
  icon: 'size-11 text-xl',
  'icon-sm': 'size-9 text-lg',
};

/** One look for every button and link that acts like a button: `<button appButton icon="heroPlus">Add</button>` */
@Component({
  selector: 'button[appButton], a[appButton], label[appButton]',
  imports: [NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.disabled]': 'disabled() || loading() ? "" : null',
    '[attr.aria-busy]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span
        class="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        aria-hidden="true"
      ></span>
    } @else if (icon()) {
      <ng-icon class="shrink-0" [name]="icon()" [class.text-lg]="!size().startsWith('icon')" />
    }
    <ng-content />
  `,
})
export class Button {
  readonly variant = input<keyof typeof VARIANTS>('secondary');
  readonly size = input<keyof typeof SIZES>('md');
  readonly icon = input('');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  protected readonly classes = computed(
    () =>
      `inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-55 ${VARIANTS[this.variant()]} ${SIZES[this.size()]}`,
  );
}
