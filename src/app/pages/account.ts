import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Session } from '../core/session';
import { Toast } from '../ui/toasts';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="mb-6">Your account</h1>
    @if (user(); as u) {
      <section class="card mb-5 max-w-xl p-6">
        <p class="font-medium">{{ u.name }}</p>
        <p class="text-muted">{{ u.email }}</p>
        @if (u.employee_id) {
          <a class="link mt-3 inline-block text-sm" [routerLink]="['/people', u.employee_id]"
            >Open your employee record</a
          >
        }
      </section>
      <section class="card max-w-xl p-6">
        <h2 class="mb-4">Change password</h2>
        @if (u.is_demo) {
          <p class="text-sm text-muted">
            This demo account is shared, so its password cannot be changed.
          </p>
        } @else {
          <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4">
            <input type="email" class="hidden" autocomplete="username" [value]="u.email" readonly />
            <div>
              <label class="label" for="current">Current password</label
              ><input
                id="current"
                type="password"
                class="input"
                autocomplete="current-password"
                formControlName="current"
              />
            </div>
            <div>
              <label class="label" for="next">New password</label
              ><input
                id="next"
                type="password"
                class="input"
                autocomplete="new-password"
                formControlName="next"
              />
              <p class="mt-1.5 text-sm text-muted">
                At least 8 characters. Other devices will be signed out.
              </p>
            </div>
            @if (error()) {
              <p class="field-error" role="alert">{{ error() }}</p>
            }
            <button class="btn btn-main" [disabled]="busy()">Change password</button>
          </form>
        }
      </section>
    }
  `,
})
export class Account {
  private readonly api = inject(Api);
  private readonly toast = inject(Toast);
  protected readonly user = inject(Session).user;
  protected readonly form = inject(NonNullableFormBuilder).group({
    current: ['', Validators.required],
    next: ['', [Validators.required, Validators.minLength(8)]],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected save() {
    this.error.set('');
    if (this.form.invalid)
      return this.error.set(
        'Enter your current password, and a new one with at least 8 characters.',
      );
    this.busy.set(true);
    const { current, next } = this.form.getRawValue();
    this.api.changePassword(current, next).subscribe({
      next: ({ message }) => {
        this.busy.set(false);
        this.form.reset();
        this.toast.show(message);
      },
      error: (err: Error) => {
        this.busy.set(false);
        this.error.set(err.message);
      },
    });
  }
}
