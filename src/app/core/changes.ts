import { Injectable, signal } from '@angular/core';

/** Lets open pages refresh when leave changes somewhere else, for example in the assistant. */
@Injectable({ providedIn: 'root' })
export class Changes {
  readonly leave = signal(0);
  leaveChanged = () => this.leave.update((n) => n + 1);
}
