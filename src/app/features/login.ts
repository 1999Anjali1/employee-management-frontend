import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Api } from '../core/api';
import { Session } from '../core/session';
import { AuthFrame } from './auth-frame';
import { Button, FormField, Input } from '../shared';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthFrame, Button, FormField, Input],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-frame heading="Sign in" text="People, leave and documents in one place.">
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-5">
        <app-field label="Email" name="email"
          ><input appInput type="email" autocomplete="username" formControlName="email"
        /></app-field>
        <app-field label="Password" name="password">
          <a
            aside
            class="text-sm font-medium text-brand hover:underline"
            routerLink="/forgot-password"
            >Forgot password?</a
          >
          <input
            appInput
            type="password"
            autocomplete="current-password"
            formControlName="password"
          />
        </app-field>
        @if (error()) {
          <p class="rounded-lg bg-bad-soft px-3.5 py-2.5 text-sm text-bad" role="alert">
            {{ error() }}
          </p>
        }
        <button appButton variant="primary" class="w-full" [loading]="busy()">Sign in</button>
        @if (slow()) {
          <p class="text-center text-sm text-muted" role="status">
            The free server is waking up. This can take about a minute.
          </p>
        }
        <p class="text-center text-sm text-muted">New employee? Ask your HR team for an invite.</p>
      </form>
      @if (options()?.demo) {
        <div below class="mt-5 rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 class="font-semibold">Try the demo</h2>
          <p class="mt-1 mb-4 text-sm text-muted">
            Each role sees a different app. All people are invented.
          </p>
          <div class="grid gap-2.5 sm:grid-cols-3">
            @for (role of demo; track role.email) {
              <button
                appButton
                variant="soft"
                class="px-2!"
                type="button"
                [icon]="role.icon"
                [disabled]="busy()"
                (click)="tryDemo(role.email)"
              >
                {{ role.name }}
              </button>
            }
          </div>
        </div>
      }
    </app-auth-frame>
  `,
})
export class Login {
  readonly returnUrl = input<string>();
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  protected readonly options = toSignal(
    this.api.options().pipe(catchError(() => of({ demo: false }))),
  );
  protected readonly demo = [
    { name: 'HR admin', icon: 'heroUsers', email: 'admin@example.com' },
    { name: 'Manager', icon: 'heroCheckCircle', email: 'manager@example.com' },
    { name: 'Employee', icon: 'heroUser', email: 'employee@example.com' },
  ];
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly busy = signal(false);
  protected readonly slow = signal(false);
  protected readonly error = signal('');

  protected tryDemo(email: string) {
    this.form.setValue({ email, password: 'demo12345' });
    this.submit();
  }

  protected submit() {
    if (this.form.invalid) return this.error.set('Enter your email and password.');
    this.busy.set(true);
    this.error.set('');
    const timer = setTimeout(() => this.slow.set(true), 4000);
    const done = () => {
      clearTimeout(timer);
      this.slow.set(false);
      this.busy.set(false);
    };
    const { email, password } = this.form.getRawValue();
    this.api.signIn(email, password).subscribe({
      next: (user) => {
        done();
        this.session.user.set(user);
        // Only paths inside this app, never a link to another site.
        const url = this.returnUrl();
        this.router.navigateByUrl(url && /^\/(?![/\\])/.test(url) ? url : '/');
      },
      error: (err: Error) => {
        done();
        this.error.set(err.message);
      },
    });
  }
}
