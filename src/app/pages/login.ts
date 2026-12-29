import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Api } from '../core/api';
import { Session } from '../core/session';
import { AuthFrame } from '../ui/auth-frame';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-auth-frame heading="Sign in" text="People, leave and documents in one place.">
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
        <div>
          <label class="label" for="email">Email</label>
          <input
            class="input"
            id="email"
            type="email"
            autocomplete="username"
            formControlName="email"
          />
        </div>
        <div>
          <div class="flex justify-between">
            <label class="label" for="password">Password</label
            ><a class="link text-sm" routerLink="/forgot-password">Forgot password?</a>
          </div>
          <input
            class="input"
            id="password"
            type="password"
            autocomplete="current-password"
            formControlName="password"
          />
        </div>
        @if (error()) {
          <p class="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="alert">
            {{ error() }}
          </p>
        }
        <button class="btn btn-main w-full" [disabled]="busy()">
          {{ busy() ? 'Signing in…' : 'Sign in' }}
        </button>
        @if (slow()) {
          <p class="text-center text-sm text-muted" role="status">
            The free server is waking up. This can take about a minute.
          </p>
        }
      </form>
      @if (options()?.demo) {
        <div below class="card mt-4 p-5">
          <h2>Try the demo</h2>
          <p class="mt-1 mb-4 text-sm text-muted">
            Each role sees a different app. All people are invented.
          </p>
          <div class="grid grid-cols-3 gap-2">
            @for (role of demo; track role.email) {
              <button
                type="button"
                class="btn px-2"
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
    { name: 'HR admin', email: 'admin@example.com' },
    { name: 'Manager', email: 'manager@example.com' },
    { name: 'Employee', email: 'employee@example.com' },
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
