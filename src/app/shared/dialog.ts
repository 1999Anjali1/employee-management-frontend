import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Button } from './button';

let count = 0;

/** A native dialog: the browser keeps focus inside, closes on Escape and gives focus back. */
@Component({
  selector: 'app-dialog',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="m-auto w-[min(94vw,30rem)] overflow-visible rounded-2xl p-0 text-ink shadow-float"
      [attr.aria-labelledby]="id"
      (close)="closed.emit()"
      (click)="closeOutside($event)"
    >
      <div class="max-h-[88dvh] overflow-y-auto p-6">
        <div class="mb-5 flex items-start justify-between gap-4">
          <h2 class="pt-1.5 text-lg leading-snug font-semibold" [id]="id">{{ heading() }}</h2>
          <button
            appButton
            variant="ghost"
            size="icon-sm"
            icon="heroXMark"
            type="button"
            aria-label="Close"
            (click)="closed.emit()"
          ></button>
        </div>
        <ng-content />
      </div>
    </dialog>
  `,
})
export class Dialog {
  readonly heading = input.required<string>();
  readonly closed = output<void>();
  protected readonly id = `dialog-${count++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** A handler that returns false would cancel the click, and with it every submit button inside. */
  protected closeOutside(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.closed.emit();
  }

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal?.());
  }
}
