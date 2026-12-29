import { computed, Injectable, signal } from '@angular/core';
import { User } from './models';

/** Who is signed in. The session itself is an HttpOnly cookie, so scripts can never read it. */
@Injectable({ providedIn: 'root' })
export class Session {
  /** undefined: not checked yet. null: signed out. */
  readonly user = signal<User | null | undefined>(undefined);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly canDecide = computed(() => this.isAdmin() || this.user()?.role === 'manager');
}
