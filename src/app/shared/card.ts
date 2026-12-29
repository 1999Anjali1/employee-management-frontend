import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A white panel with an optional heading row: `<app-card heading="Details"><a actions>…</a> … </app-card>` */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block overflow-hidden rounded-xl border border-line bg-white shadow-card' },
  template: `
    @if (heading()) {
      <div
        class="flex min-h-15 items-center justify-between gap-3 border-b border-line px-5 py-2.5"
      >
        <h2 class="text-base font-semibold">{{ heading() }}</h2>
        <ng-content select="[actions]" />
      </div>
    }
    <div [class.p-5]="padded()"><ng-content /></div>
  `,
})
export class Card {
  readonly heading = input('');
  readonly padded = input(false);
}
