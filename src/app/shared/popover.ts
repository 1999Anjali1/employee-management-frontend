import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * A floating panel next to its anchor. It uses the browser's popover layer, so no card or table can cut it off,
 * and it still works inside an open dialog. Show it with @if and hide it when `closed` fires.
 */
@Component({
  selector: 'app-popover',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerdown)': 'outside($event)',
    '(window:resize)': 'place()',
    '(document:scroll.capture)': 'place()',
  },
  template: `
    <div
      #panel
      popover="manual"
      class="fixed inset-auto m-0 overflow-hidden rounded-xl border border-line bg-white p-0 text-ink shadow-float"
    >
      <ng-content />
    </div>
  `,
})
export class Popover {
  readonly anchor = input.required<HTMLElement>();
  readonly align = input<'start' | 'end'>('start');
  readonly matchWidth = input(false);
  readonly closed = output<void>();
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => {
      this.panel().nativeElement.showPopover?.();
      this.place();
    });
    // The content can change height, for example while a list is filtered.
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => this.place());
      afterNextRender(() => observer.observe(this.panel().nativeElement));
    }
  }

  protected outside(event: Event) {
    const target = event.target as Node;
    if (!this.host.nativeElement.contains(target) && !this.anchor().contains(target))
      this.closed.emit();
  }

  /** Below the anchor if there is room, otherwise above, and always inside the window. */
  protected place() {
    const panel = this.panel().nativeElement;
    const box = this.anchor().getBoundingClientRect();
    const gap = 6;
    if (this.matchWidth()) panel.style.width = `${Math.max(box.width, 176)}px`;
    const { offsetWidth: width, offsetHeight: height } = panel;
    const below = window.innerHeight - box.bottom - gap;
    const top = below >= height || below >= box.top ? box.bottom + gap : box.top - gap - height;
    const left = this.align() === 'end' ? box.right - width : box.left;
    panel.style.top = `${Math.max(8, Math.min(top, window.innerHeight - height - 8))}px`;
    panel.style.left = `${Math.max(8, Math.min(left, window.innerWidth - width - 8))}px`;
  }
}
