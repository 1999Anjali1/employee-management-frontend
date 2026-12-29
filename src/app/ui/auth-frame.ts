import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-auth-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="flex min-h-dvh items-center justify-center px-4 py-10">
      <div class="w-full max-w-[26rem]">
        <div class="mb-7 flex items-center gap-3">
          <img src="favicon.svg" alt="" class="size-9" /><span class="text-lg font-semibold"
            >EMS Suite</span
          >
        </div>
        <div class="card p-7">
          <h1>{{ heading() }}</h1>
          @if (text()) {
            <p class="mt-2 text-muted">{{ text() }}</p>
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
