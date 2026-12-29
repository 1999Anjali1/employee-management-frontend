import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Popover } from './popover';

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  danger?: boolean;
}

/** A button that opens a list of actions. Arrow keys move, Escape closes. */
@Component({
  selector: 'app-menu',
  imports: [Popover, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #trigger
      type="button"
      class="flex items-center rounded-lg transition-colors hover:bg-canvas"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-label]="label()"
      (click)="open() ? close() : show()"
      (keydown.arrowdown)="$event.preventDefault(); show()"
    >
      <ng-content />
    </button>
    @if (open()) {
      <app-popover [anchor]="trigger" align="end" (closed)="close(false)">
        <div
          role="menu"
          class="min-w-52 p-1.5"
          [attr.aria-label]="label()"
          (keydown)="onKey($event)"
        >
          @for (item of items(); track item.id) {
            <button
              type="button"
              role="menuitem"
              tabindex="-1"
              class="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm outline-none focus:bg-brand-soft"
              [class.text-bad]="item.danger"
              (pointermove)="$any($event.currentTarget).focus()"
              (click)="choose(item.id)"
            >
              <ng-icon [name]="item.icon" class="text-lg" />{{ item.label }}
            </button>
          }
        </div>
      </app-popover>
    }
  `,
})
export class Menu {
  readonly items = input.required<readonly MenuItem[]>();
  readonly label = input.required<string>();
  readonly picked = output<string>();
  protected readonly open = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  protected show() {
    this.open.set(true);
    setTimeout(() => this.buttons()[0]?.focus());
  }
  protected close(focus = true) {
    this.open.set(false);
    if (focus) this.trigger().nativeElement.focus();
  }
  protected choose(id: string) {
    this.close();
    this.picked.emit(id);
  }
  protected onKey(event: KeyboardEvent) {
    if (event.key === 'Tab') return this.close();
    const list = this.buttons();
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    const next: Record<string, number> = {
      ArrowDown: (index + 1) % list.length,
      ArrowUp: (index - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    };
    if (event.key === 'Escape') this.close();
    else if (event.key in next) list[next[event.key]].focus();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  private buttons = () => [
    ...this.host.nativeElement.querySelectorAll<HTMLButtonElement>('[role=menuitem]'),
  ];
}
