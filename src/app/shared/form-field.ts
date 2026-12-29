import { ChangeDetectionStrategy, Component, Directive, inject, input } from '@angular/core';

/** Label, hint and error around one control. The control inside picks up the id and the error by itself. */
@Component({
  selector: 'app-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="mb-1.5 flex items-baseline justify-between gap-3">
      <label class="text-sm font-medium" [for]="name()" [id]="name() + '-label'"
        >{{ label() }}
        @if (optional()) {
          <span class="font-normal text-muted"> (optional)</span>
        }
      </label>
      <ng-content select="[aside]" />
    </div>
    <ng-content />
    @if (error()) {
      <p class="mt-1.5 text-sm text-bad" [id]="name() + '-error'">{{ error() }}</p>
    } @else if (hint()) {
      <p class="mt-1.5 text-sm text-muted" [id]="name() + '-hint'">{{ hint() }}</p>
    }
  `,
})
export class FormField {
  readonly label = input.required<string>();
  readonly name = input.required<string>();
  readonly hint = input('');
  readonly error = input('');
  readonly optional = input(false);
  describedBy = () =>
    this.error() ? `${this.name()}-error` : this.hint() ? `${this.name()}-hint` : null;
}

export const CONTROL =
  'block w-full rounded-lg border border-field bg-white text-sm text-ink shadow-card transition-colors placeholder:text-muted hover:border-muted focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand/35 aria-invalid:border-bad disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted';

@Directive({
  selector: 'input[appInput], textarea[appInput]',
  host: {
    class: CONTROL + ' min-h-11 px-3.5 [textarea&]:py-2.5',
    '[id]': 'field?.name() ?? id()',
    '[attr.aria-invalid]': 'field?.error() ? true : null',
    '[attr.aria-describedby]': 'field?.describedBy()',
  },
})
export class Input {
  /** Only needed without a field around it. */
  readonly id = input('');
  protected readonly field = inject(FormField, { optional: true });
}
