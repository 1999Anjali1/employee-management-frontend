import { NgIcon } from '@ng-icons/core';
import { Button } from './button';
import { ChangeDetectionStrategy, Component, inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Toast {
  readonly items = signal<{ id: number; text: string; bad: boolean }[]>([]);
  private next = 0;

  show(text: string, bad = false) {
    const id = this.next++;
    this.items.update((list) => [...list.slice(-2), { id, text, bad }]);
    setTimeout(() => this.dismiss(id), bad ? 8000 : 4500);
  }
  error = (err: Error) => this.show(err.message, true);
  dismiss = (id: number) => this.items.update((list) => list.filter((t) => t.id !== id));
}

@Component({
  selector: 'app-toasts',
  imports: [NgIcon, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed bottom-5 left-1/2 z-50 flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      @for (t of toast.items(); track t.id) {
        <div
          class="flex items-center gap-3 rounded-xl border border-line bg-white py-2 pr-2 pl-4 text-sm text-ink shadow-float"
        >
          <ng-icon
            [name]="t.bad ? 'heroExclamationTriangle' : 'heroCheckCircle'"
            class="shrink-0 text-xl"
            [class]="t.bad ? 'text-bad' : 'text-good'"
          />
          <span class="flex-1">{{ t.text }}</span>
          <button
            appButton
            variant="ghost"
            size="icon-sm"
            icon="heroXMark"
            type="button"
            aria-label="Close message"
            (click)="toast.dismiss(t.id)"
          ></button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toast = inject(Toast);
}
