import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

/** One number that opens the page behind it. */
@Component({
  selector: 'app-stat',
  imports: [RouterLink, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      [routerLink]="link()"
      class="flex h-full items-center gap-4 rounded-xl border border-line bg-white p-4 max-sm:flex-col max-sm:items-start max-sm:gap-2.5 sm:p-4.5 shadow-card transition-colors hover:border-brand"
    >
      <span
        class="flex size-10 shrink-0 sm:size-12 items-center justify-center rounded-xl text-2xl"
        [class]="warn() ? 'bg-warn-soft text-warn' : 'bg-brand-soft text-brand'"
        ><ng-icon [name]="icon()"
      /></span>
      <span
        ><span class="block text-2xl leading-tight font-semibold tabular-nums">{{ value() }}</span
        ><span class="block text-sm leading-snug text-muted">{{ label() }}</span></span
      >
    </a>
  `,
})
export class Stat {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly icon = input.required<string>();
  readonly link = input.required<string>();
  readonly warn = input(false);
}
