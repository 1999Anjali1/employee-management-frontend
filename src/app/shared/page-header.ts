import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

/** The title of a page, with its actions on the right. */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mb-6 block' },
  template: `
    @if (back(); as link) {
      <a
        [routerLink]="link"
        class="mb-3 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        ><ng-icon name="heroArrowLeft" />{{ backText() }}</a
      >
    }
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div class="flex min-w-0 items-center gap-4">
        <ng-content select="[lead]" />
        <div class="min-w-0">
          <h1 class="text-2xl leading-tight font-semibold tracking-tight">{{ heading() }}</h1>
          @if (text()) {
            <p class="mt-1 text-muted">{{ text() }}</p>
          }
        </div>
      </div>
      <div class="flex flex-wrap gap-2.5"><ng-content /></div>
    </div>
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly text = input('');
  readonly back = input<string | unknown[] | null>(null);
  readonly backText = input('Back');
}
