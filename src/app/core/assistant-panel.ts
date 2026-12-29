import { Injectable, signal } from '@angular/core';

/** Whether the assistant is open. The button is in the header, the panel is next to the page. */
@Injectable({ providedIn: 'root' })
export class AssistantPanel {
  readonly open = signal(false);
}
