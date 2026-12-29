import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Params, RouterLink } from '@angular/router';

export interface Tab {
  id: string;
  label: string;
  query?: Params;
  count?: number;
}

/** Tabs that are links, so each one has its own address and the back button works. */
@Component({
  selector: 'app-tabs',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mb-5 block' },
  template: `
    <nav class="inline-flex gap-1 rounded-xl bg-line/60 p-1" [attr.aria-label]="label()">
      @for (tab of tabs(); track tab.id) {
        <a
          [routerLink]="[]"
          [queryParams]="tab.query ?? {}"
          class="flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors"
          [class]="
            tab.id === active() ? 'bg-white text-ink shadow-card' : 'text-muted hover:text-ink'
          "
          [attr.aria-current]="tab.id === active() ? 'page' : null"
        >
          {{ tab.label }}
          @if (tab.count) {
            <span class="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{{
              tab.count
            }}</span>
          }
        </a>
      }
    </nav>
  `,
})
export class Tabs {
  readonly tabs = input.required<readonly Tab[]>();
  readonly active = input.required<string>();
  readonly label = input('Sections');
}
