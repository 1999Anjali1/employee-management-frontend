import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div class="w-full max-w-[27rem]">
        <div class="mb-7 flex items-center justify-center gap-3">
          <img src="favicon.svg" alt="" class="size-10" /><span
            class="text-xl font-semibold tracking-tight"
            >EMS Suite</span
          >
        </div>
        <div class="rounded-2xl border border-line bg-white p-7 shadow-card sm:p-8">
          <h1 class="text-2xl font-semibold tracking-tight">{{ heading() }}</h1>
          @if (text()) {
            <p class="mt-1.5 text-muted">{{ text() }}</p>
          }
          <div class="mt-6"><ng-content /></div>
        </div>
        <ng-content select="[below]" />
      </div>
    </main>
  `,
})
export class AuthFrame {
  readonly heading = input.required<string>();
  readonly text = input('');
}
