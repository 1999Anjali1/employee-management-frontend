import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Input } from './form-field';

@Component({
  selector: 'app-search',
  imports: [ReactiveFormsModule, NgIcon, Input],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block' },
  template: `
    <ng-icon
      name="heroMagnifyingGlass"
      class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-lg text-muted"
    />
    <input
      appInput
      type="search"
      class="pl-11!"
      [attr.aria-label]="label()"
      [placeholder]="label()"
      [formControl]="control()"
    />
  `,
})
export class Search {
  readonly control = input.required<FormControl<string>>();
  readonly label = input('Search');
}
