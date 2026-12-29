import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { CONTROL, FormField } from './form-field';
import { Popover } from './popover';

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

let count = 0;

/**
 * A dropdown that works with forms (`formControlName`) and without (`[(value)]`).
 * Keyboard: arrows, Home, End, Enter, Escape, and typing the first letters. Long lists get a search box.
 */
@Component({
  selector: 'app-select',
  imports: [NgIcon, Popover],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Select), multi: true }],
  host: { class: 'block' },
  template: `
    <button
      #trigger
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      [class]="control"
      [id]="field?.name() ?? listId + '-trigger'"
      [disabled]="off()"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-activedescendant]="
        open() && !withSearch() && active() >= 0 ? listId + '-' + active() : null
      "
      [attr.aria-label]="label() ? label() + ': ' + text() : null"
      [attr.aria-labelledby]="field ? field.name() + '-label ' + field.name() : null"
      [attr.aria-invalid]="field?.error() ? true : null"
      [attr.aria-describedby]="field?.describedBy()"
      (click)="open() ? close() : show()"
      (keydown)="onKey($event)"
      (blur)="touched()"
    >
      <span class="min-w-0 flex-1 truncate" [class.text-muted]="!selected() && !value()">{{
        text()
      }}</span>
      <ng-icon
        name="heroChevronDown"
        class="shrink-0 text-base text-muted transition-transform"
        [class.rotate-180]="open()"
      />
    </button>

    @if (open()) {
      <app-popover [anchor]="trigger" [matchWidth]="true" (closed)="close(false)">
        @if (withSearch()) {
          <div class="border-b border-line p-2">
            <input
              #search
              type="text"
              role="combobox"
              autocomplete="off"
              aria-expanded="true"
              aria-autocomplete="list"
              class="h-10 w-full rounded-md bg-canvas px-3 text-sm outline-none placeholder:text-muted"
              [attr.aria-label]="'Search ' + (label() || field?.label() || 'options')"
              [attr.aria-controls]="listId"
              [attr.aria-activedescendant]="active() >= 0 ? listId + '-' + active() : null"
              [placeholder]="allowNew() ? 'Search or type a new one' : 'Search'"
              [value]="query()"
              (input)="query.set($any($event.target).value); active.set(0)"
              (keydown)="onKey($event)"
            />
          </div>
        }
        <ul
          role="listbox"
          class="max-h-64 overflow-y-auto p-1.5"
          [id]="listId"
          [attr.aria-label]="label() || field?.label() || 'Options'"
        >
          @for (option of shown(); track option.value; let i = $index) {
            <li
              role="option"
              class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm"
              [id]="listId + '-' + i"
              [attr.aria-selected]="option.value === value()"
              [class.bg-brand-soft]="i === active()"
              [class.font-medium]="option.value === value()"
              (pointermove)="active.set(i)"
              (pointerdown)="$event.preventDefault()"
              (click)="choose(option)"
            >
              <span class="min-w-0 flex-1"
                ><span class="block truncate">{{ option.label }}</span>
                @if (option.hint) {
                  <span class="block truncate text-xs font-normal text-muted">{{
                    option.hint
                  }}</span>
                }
              </span>
              @if (option.value === value()) {
                <ng-icon name="heroCheck" class="shrink-0 text-base text-brand" />
              }
            </li>
          } @empty {
            <li class="px-3 py-4 text-center text-sm text-muted">Nothing found</li>
          }
        </ul>
      </app-popover>
    }
  `,
})
export class Select implements ControlValueAccessor {
  readonly options = input.required<readonly Option[]>();
  readonly value = model('');
  /** Needed when there is no field label around it, for example in a filter bar. */
  readonly label = input('');
  readonly placeholder = input('Choose');
  readonly searchable = input<boolean | 'auto'>('auto');
  readonly allowNew = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly control = CONTROL + ' flex h-11 items-center gap-2 px-3.5 text-left';
  protected readonly field = inject(FormField, { optional: true });
  protected readonly listId = `select-${count++}`;
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly active = signal(-1);
  private readonly formDisabled = signal(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private typed = '';
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly off = computed(() => this.disabled() || this.formDisabled());
  protected readonly withSearch = computed(
    () =>
      this.allowNew() ||
      (this.searchable() === 'auto' ? this.options().length > 8 : this.searchable() === true),
  );
  protected readonly selected = computed(() =>
    this.options().find((o) => o.value === this.value()),
  );
  protected readonly text = computed(
    () => this.selected()?.label ?? (this.value() || this.placeholder()),
  );
  protected readonly shown = computed<Option[]>(() => {
    const q = this.query().trim();
    if (!q) return [...this.options()];
    const found = this.options().filter((o) =>
      `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q.toLowerCase()),
    );
    const exists = this.options().some((o) => o.label.toLowerCase() === q.toLowerCase());
    return this.allowNew() && !exists
      ? [...found, { value: q, label: q, hint: 'Add as new' }]
      : found;
  });

  protected change: (value: string) => void = () => undefined;
  protected touched: () => void = () => undefined;
  writeValue = (value: unknown) => this.value.set(value == null ? '' : String(value));
  registerOnChange = (fn: (value: string) => void) => (this.change = fn);
  registerOnTouched = (fn: () => void) => (this.touched = fn);
  setDisabledState = (disabled: boolean) => this.formDisabled.set(disabled);

  protected show() {
    this.query.set('');
    this.open.set(true);
    this.active.set(
      Math.max(
        0,
        this.shown().findIndex((o) => o.value === this.value()),
      ),
    );
    setTimeout(() => {
      this.search()?.nativeElement.focus();
      this.reveal();
    });
  }

  protected close(focus = true) {
    this.open.set(false);
    if (focus) this.trigger().nativeElement.focus();
  }

  protected choose(option: Option) {
    this.value.set(option.value);
    this.change(option.value);
    this.close();
  }

  protected onKey(event: KeyboardEvent) {
    const { key } = event;
    if (!this.open()) {
      if (['ArrowDown', 'ArrowUp'].includes(key)) {
        event.preventDefault();
        this.show();
      } else if (key.length === 1 && key !== ' ') this.jump(key);
      return;
    }
    const last = this.shown().length - 1;
    const inSearch = event.target === this.search()?.nativeElement;
    if (key === 'Tab') return this.close();
    if (key === 'Escape') {
      event.stopPropagation(); // keep a dialog around it open
    } else if (key === 'ArrowDown') this.active.set(Math.min(last, this.active() + 1));
    else if (key === 'ArrowUp') this.active.set(Math.max(0, this.active() - 1));
    else if (key === 'Home' && !inSearch) this.active.set(0);
    else if (key === 'End' && !inSearch) this.active.set(last);
    else if (key !== 'Enter' && !(key === ' ' && !inSearch)) {
      if (inSearch || key.length !== 1 || event.ctrlKey || event.metaKey) return;
      if (!this.withSearch()) return this.jump(key);
      // Letters typed before the search box has focus still count.
      event.preventDefault();
      this.query.update((q) => q + key);
      this.active.set(0);
      this.search()?.nativeElement.focus();
      return;
    }
    event.preventDefault();
    if (key === 'Escape') return this.close();
    if (key === 'Enter' || key === ' ') {
      const option = this.shown()[this.active()];
      return option ? this.choose(option) : undefined;
    }
    this.reveal();
  }

  /** Typing "fi" goes to "Finance", like a native dropdown. */
  private jump(letter: string) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => (this.typed = ''), 700);
    this.typed += letter.toLowerCase();
    const index = this.options().findIndex((o) => o.label.toLowerCase().startsWith(this.typed));
    if (index < 0) return;
    if (this.open()) {
      this.active.set(index);
      this.reveal();
    } else {
      this.value.set(this.options()[index].value);
      this.change(this.value());
    }
  }

  private reveal() {
    setTimeout(() =>
      document
        .getElementById(`${this.listId}-${this.active()}`)
        ?.scrollIntoView?.({ block: 'nearest' }),
    );
  }
}
