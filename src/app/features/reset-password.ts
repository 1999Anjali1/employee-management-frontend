import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { AuthFrame } from './auth-frame';
import { Button, FormField, Input, Toast } from '../shared';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, AuthFrame, Button, FormField, Input],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-frame heading="Choose a password">
      <form (ngSubmit)="submit()" class="space-y-5">
        <app-field
          label="New password"
          name="password"
          hint="At least 8 characters."
          [error]="error()"
          ><input appInput type="password" autocomplete="new-password" [formControl]="password"
        /></app-field>
        <button appButton variant="primary" class="w-full" [loading]="busy()">Save password</button>
      </form>
      <p class="mt-5 text-center text-sm">
        <a class="font-medium text-brand hover:underline" routerLink="/forgot-password"
          >Ask for a new link</a
        >
      </p>
    </app-auth-frame>
  `,
})
export class ResetPassword {
  readonly token = input('');
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  protected readonly password = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(8)],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected submit() {
    if (!this.token())
      return this.error.set('This link is not complete. Open it from your email again.');
    if (this.password.invalid) return this.error.set('Use at least 8 characters.');
    this.busy.set(true);
    this.api.resetPassword(this.token(), this.password.value).subscribe({
      next: ({ message }) => {
        this.toast.show(message);
        this.router.navigate(['/login']);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.busy.set(false);
      },
    });
  }
}
