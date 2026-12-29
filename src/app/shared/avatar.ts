import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const TINTS = [
  'bg-[#dce7fb] text-[#1b48b3]',
  'bg-[#dcf0e6] text-[#146c43]',
  'bg-[#fbead0] text-[#7a4a00]',
  'bg-[#f7dfe4] text-[#96283f]',
  'bg-[#d9eef2] text-[#0f5d6c]',
];
const SIZES = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-16 text-xl' };

/** Initials on a colour. A person always gets the same colour, which helps to find them in a list. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()', 'aria-hidden': 'true' },
  template: `{{ initials() }}`,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input<keyof typeof SIZES>('md');
  protected readonly initials = computed(() =>
    this.name()
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );
  protected readonly classes = computed(() => {
    const sum = [...this.name()].reduce((n, c) => n + c.charCodeAt(0), 0);
    return `inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${SIZES[this.size()]} ${TINTS[sum % TINTS.length]}`;
  });
}
