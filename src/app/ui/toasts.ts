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
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed bottom-5 left-1/2 z-50 flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      @for (t of toast.items(); track t.id) {
        <div
          class="flex items-start justify-between gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg"
          [class]="t.bad ? 'bg-bad' : 'bg-ink'"
        >
          <span>{{ t.text }}</span>
          <button
            type="button"
            class="font-medium underline underline-offset-2"
            (click)="toast.dismiss(t.id)"
          >
            Close
          </button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  protected readonly toast = inject(Toast);
}
