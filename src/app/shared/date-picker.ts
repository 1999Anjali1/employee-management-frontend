import {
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
import { addDays, formatDate, isWeekend, today } from '../core/dates';
import { Button } from './button';
import { CONTROL, FormField } from './form-field';
import { Popover } from './popover';

const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const full = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });
const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
/** The same day in another month, or the last day if that month is shorter. */
function addMonths(iso: string, months: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

/** A calendar that starts on Sunday and shades Friday and Saturday. The value is 'YYYY-MM-DD'. */
@Component({
  selector: 'app-date-picker',
  imports: [NgIcon, Popover, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DatePicker), multi: true },
  ],
  host: { class: 'block' },
  template: `
    <button
      #trigger
      type="button"
      aria-haspopup="dialog"
      [class]="control"
      [id]="field?.name() ?? ''"
      [disabled]="off()"
      [attr.aria-expanded]="open()"
      [attr.aria-labelledby]="field ? field.name() + '-label ' + field.name() : null"
      [attr.aria-invalid]="field?.error() ? true : null"
      [attr.aria-describedby]="field?.describedBy()"
      (click)="open() ? close() : show()"
      (blur)="touched()"
    >
      <span class="flex-1 truncate" [class.text-muted]="!value()">{{
        value() ? pretty(value()) : 'Choose a date'
      }}</span>
      <ng-icon name="heroCalendarDays" class="shrink-0 text-lg text-muted" />
    </button>
    @if (open()) {
      <app-popover [anchor]="trigger" (closed)="close(false)">
        <div
          role="dialog"
          [attr.aria-label]="field?.label() || 'Choose a date'"
          class="w-80 p-3"
          (keydown)="onKey($event)"
        >
          <div class="mb-2 flex items-center justify-between">
            <span class="flex">
              <button
                appButton
                variant="ghost"
                size="icon-sm"
                icon="heroChevronDoubleLeft"
                type="button"
                aria-label="Previous year"
                (click)="go(-12)"
              ></button>
              <button
                appButton
                variant="ghost"
                size="icon-sm"
                icon="heroChevronLeft"
                type="button"
                aria-label="Previous month"
                (click)="go(-1)"
              ></button>
            </span>
            <span class="text-sm font-semibold" aria-live="polite">{{ title() }}</span>
            <span class="flex">
              <button
                appButton
                variant="ghost"
                size="icon-sm"
                icon="heroChevronRight"
                type="button"
                aria-label="Next month"
                (click)="go(1)"
              ></button>
              <button
                appButton
                variant="ghost"
                size="icon-sm"
                icon="heroChevronDoubleRight"
                type="button"
                aria-label="Next year"
                (click)="go(12)"
              ></button>
            </span>
          </div>
          <div class="grid grid-cols-7 text-center text-xs text-muted" aria-hidden="true">
            @for (d of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']; track d) {
              <span class="py-1.5">{{ d }}</span>
            }
          </div>
          <div class="grid grid-cols-7 gap-0.5">
            @for (d of days(); track d; let first = $first) {
              <button
                type="button"
                class="flex h-10 items-center justify-center rounded-lg text-sm tabular-nums transition-colors disabled:text-field disabled:line-through"
                [style.grid-column-start]="first ? column(d) : null"
                [class]="
                  d === value()
                    ? 'bg-brand font-semibold text-white'
                    : (weekend(d) ? 'bg-canvas text-muted' : 'text-ink') +
                      ' enabled:hover:bg-brand-soft'
                "
                [class.ring-1]="d === now && d !== value()"
                [class.ring-brand]="d === now"
                [disabled]="!!min() && d < min()"
                [tabindex]="d === cursor() ? 0 : -1"
                [attr.data-day]="d"
                [attr.aria-label]="name(d)"
                [attr.aria-pressed]="d === value()"
                (click)="choose(d)"
              >
                {{ +d.slice(8) }}
              </button>
            }
          </div>
        </div>
      </app-popover>
    }
  `,
})
export class DatePicker implements ControlValueAccessor {
  readonly value = model('');
  readonly min = input('');
  /** The month to open when nothing is chosen yet. */
  readonly startAt = input('');

  protected readonly control = CONTROL + ' flex h-11 items-center gap-2 px-3.5 text-left';
  protected readonly field = inject(FormField, { optional: true });
  protected readonly open = signal(false);
  protected readonly off = signal(false);
  protected readonly cursor = signal(today());
  protected readonly now = today();
  protected readonly weekend = isWeekend;
  protected readonly pretty = formatDate;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  protected readonly title = computed(() => month.format(at(this.cursor())));
  protected readonly days = computed(() => {
    const prefix = this.cursor().slice(0, 7);
    const list: string[] = [];
    for (let d = `${prefix}-01`; d.startsWith(prefix); d = addDays(d, 1)) list.push(d);
    return list;
  });
  protected name = (d: string) => full.format(at(d));
  protected column = (d: string) => at(d).getUTCDay() + 1;

  protected change: (value: string) => void = () => undefined;
  protected touched: () => void = () => undefined;
  writeValue = (value: unknown) => this.value.set(value ? String(value) : '');
  registerOnChange = (fn: (value: string) => void) => (this.change = fn);
  registerOnTouched = (fn: () => void) => (this.touched = fn);
  setDisabledState = (disabled: boolean) => this.off.set(disabled);

  protected show() {
    const start = this.value() || this.startAt() || this.now;
    this.cursor.set(this.min() && start < this.min() ? this.min() : start);
    this.open.set(true);
    this.focusDay();
  }
  protected close(focus = true) {
    this.open.set(false);
    if (focus) this.trigger().nativeElement.focus();
  }
  protected choose(d: string) {
    this.value.set(d);
    this.change(d);
    this.close();
  }
  protected go(months: number) {
    this.cursor.set(addMonths(this.cursor(), months));
  }

  protected onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      return this.close();
    }
    if (!(event.target as HTMLElement).dataset['day']) return;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(this.cursor(), -1),
      ArrowRight: () => addDays(this.cursor(), 1),
      ArrowUp: () => addDays(this.cursor(), -7),
      ArrowDown: () => addDays(this.cursor(), 7),
      PageUp: () => addMonths(this.cursor(), -1),
      PageDown: () => addMonths(this.cursor(), 1),
    };
    const next = moves[event.key]?.();
    if (!next) return;
    event.preventDefault();
    this.cursor.set(this.min() && next < this.min() ? this.min() : next);
    this.focusDay();
  }

  private focusDay() {
    setTimeout(() =>
      this.host.nativeElement.querySelector<HTMLElement>(`[data-day="${this.cursor()}"]`)?.focus(),
    );
  }
}
