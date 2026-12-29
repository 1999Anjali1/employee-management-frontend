import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api } from '../core/api';
import { Session } from '../core/session';
import { Avatar, Button, Card, FormField, Input, PageHeader, Toast } from '../shared';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, Avatar, Button, Card, FormField, Input, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header heading="Account and password" />
    @if (user(); as u) {
      <div class="max-w-xl space-y-6">
        <app-card [padded]="true"
          ><div class="flex items-center gap-4">
            <app-avatar size="lg" [name]="u.name" />
            <div>
              <p class="font-semibold">{{ u.name }}</p>
              <p class="text-sm text-muted">{{ u.email }}</p>
            </div>
          </div></app-card
        >
        <app-card heading="Change password" [padded]="true">
          @if (u.is_demo) {
            <p class="text-sm text-muted">
              This demo account is shared, so its password cannot be changed.
            </p>
          } @else {
            <form [formGroup]="form" (ngSubmit)="save()" class="space-y-5">
              <input
                type="email"
                class="hidden"
                autocomplete="username"
                [value]="u.email"
                readonly
              />
              <app-field label="Current password" name="current"
                ><input
                  appInput
                  type="password"
                  autocomplete="current-password"
                  formControlName="current"
              /></app-field>
              <app-field
                label="New password"
                name="next"
                hint="At least 8 characters. Other devices will be signed out."
                [error]="error()"
                ><input appInput type="password" autocomplete="new-password" formControlName="next"
              /></app-field>
              <button appButton variant="primary" [loading]="busy()">Change password</button>
            </form>
          }
        </app-card>
      </div>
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
