import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { AuthFrame } from '../ui/auth-frame';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, AuthFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-frame
      heading="Reset your password"
      text="We will email you a link to choose a new one."
    >
      @if (message()) {
        <p class="rounded-lg bg-good-soft px-3 py-2 text-sm text-good" role="status">
          {{ message() }}
        </p>
      } @else {
        <form (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="label" for="email">Email</label>
            <input
              class="input"
              id="email"
              type="email"
              autocomplete="username"
              [formControl]="email"
            />
            @if (error()) {
              <p class="field-error" role="alert">{{ error() }}</p>
            }
          </div>
          <button class="btn btn-main w-full" [disabled]="busy()">Send link</button>
        </form>
      }
      <p class="mt-5 text-center text-sm">
        <a class="link" routerLink="/login">Back to sign in</a>
      </p>
    </app-auth-frame>
  `,
})
export class ForgotPassword {
  private readonly api = inject(Api);
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');

  protected submit() {
    if (this.email.invalid) return this.error.set('Enter a valid email address.');
    this.busy.set(true);
    this.error.set('');
    this.api.forgotPassword(this.email.value).subscribe({
      next: ({ message }) => this.message.set(message),
      error: (err: Error) => {
        this.error.set(err.message);
        this.busy.set(false);
      },
    });
  }
}
