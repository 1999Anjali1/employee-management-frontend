import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api } from '../core/api';
import { formatRange } from '../core/dates';
import { Changes } from '../core/changes';
import { Proposal } from '../core/models';
import { Session } from '../core/session';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  steps?: string[];
  proposal?: Proposal;
  outcome?: string;
  failed?: boolean;
}

const IDEAS = {
  admin: [
    'Who is away next week?',
    'Which documents expire in 30 days?',
    'Which leave requests are waiting for me?',
    'Average salary by department',
  ],
  manager: [
    'Which leave requests are waiting for me?',
    'Who is away next week?',
    'How many annual leave days do I have left?',
  ],
  employee: [
    'How many annual leave days do I have left?',
    'Who is away next week?',
    'Does my QID expire soon?',
  ],
};

@Component({
  selector: 'app-assistant',
  imports: [FormsModule, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'open.set(false)' },
  template: `
    @if (!open()) {
      <button
        type="button"
        class="btn btn-main fixed right-5 bottom-5 z-10 min-h-12 rounded-full px-5 shadow-lg"
        (click)="show()"
      >
        <ng-icon name="heroChatBubbleLeftRight" class="text-xl" />Ask
      </button>
    } @else {
      <section
        class="fixed inset-0 z-40 flex flex-col bg-white shadow-2xl sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[25rem] sm:border-l sm:border-line"
        aria-labelledby="assistant-title"
      >
        <header class="flex items-center justify-between border-b border-line py-3 pr-3 pl-5">
          <div>
            <h2 id="assistant-title">Assistant</h2>
            <p class="text-xs text-muted">Sees only what your role allows</p>
          </div>
          <button
            type="button"
            class="btn-icon"
            aria-label="Close assistant"
            (click)="open.set(false)"
          >
            <ng-icon name="heroXMark" />
          </button>
        </header>

        <div #log class="flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite">
          @if (!messages().length) {
            <p class="text-sm text-muted">
              Ask about leave, colleagues or document dates. I can also prepare a leave request for
              you.
            </p>
            <div class="space-y-2">
              @for (idea of ideas(); track idea) {
                <button
                  type="button"
                  class="block w-full rounded-lg border border-line px-4 py-2.5 text-left text-sm hover:border-brand hover:bg-brand-soft"
                  (click)="ask(idea)"
                >
                  {{ idea }}
                </button>
              }
            </div>
          }
          @for (m of messages(); track $index) {
            @if (m.role === 'user') {
              <p
                class="ml-10 w-fit justify-self-end rounded-xl bg-brand px-4 py-2.5 text-sm whitespace-pre-line text-white"
              >
                {{ m.content }}
              </p>
            } @else {
              <div class="mr-4 text-sm">
                @for (step of m.steps; track step) {
                  <p class="mb-1 flex items-center gap-1.5 text-xs text-muted">
                    <ng-icon name="heroCheck" class="text-good" />{{ step }}
                  </p>
                }
                <p dir="auto" class="whitespace-pre-line" [class.text-bad]="m.failed">
                  {{ m.content }}
                </p>
                @if (m.proposal; as p) {
                  <div class="mt-3 rounded-lg border border-line p-4">
                    <p class="font-medium">{{ title(p) }}</p>
                    <p class="text-muted">
                      {{ range(p) }}, {{ p.days }} working {{ p.days === 1 ? 'day' : 'days' }}
                    </p>
                    @if (p.kind === 'request_leave' && p.remaining_after !== null) {
                      <p class="text-muted">
                        {{ p.remaining_after }} days left for {{ p.start_date.slice(0, 4) }} after
                        this
                      </p>
                    }
                    @if (m.outcome) {
                      <p class="mt-3 font-medium" role="status">{{ m.outcome }}</p>
                    } @else {
                      <div class="mt-3 flex gap-2">
                        <button
                          type="button"
                          class="btn btn-main btn-small"
                          [disabled]="busy()"
                          (click)="confirm(m, p)"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          class="btn btn-small"
                          [disabled]="busy()"
                          (click)="finish(m, 'Not sent.')"
                        >
                          Cancel
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          }
          @if (busy()) {
            <p class="text-sm text-muted" role="status">Working on it…</p>
          }
        </div>

        <form class="flex gap-2 border-t border-line p-4" (ngSubmit)="ask(text)">
          <label class="sr-only" for="question">Your question</label>
          <input
            #box
            id="question"
            class="input"
            name="question"
            autocomplete="off"
            maxlength="1000"
            placeholder="Ask a question"
            [(ngModel)]="text"
          />
          <button class="btn btn-main px-3" aria-label="Send" [disabled]="busy()">
            <ng-icon name="heroPaperAirplane" class="text-lg" />
          </button>
        </form>
      </section>
    }
  `,
})
export class Assistant {
  private readonly api = inject(Api);
  private readonly changes = inject(Changes);
  private readonly session = inject(Session);
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly messages = signal<Message[]>([]);
  protected readonly ideas = computed(() => IDEAS[this.session.user()?.role ?? 'employee']);
  protected text = '';

  protected show() {
    this.open.set(true);
    setTimeout(() => this.box()?.nativeElement.focus());
  }

  protected ask(question: string) {
    const content = question.trim();
    if (!content || this.busy()) return;
    this.text = '';
    this.add({ role: 'user', content });
    this.busy.set(true);
    // Only the last few messages go along, and never failed ones.
    const history = this.messages()
      .filter((m) => !m.failed)
      .slice(-9)
      .map(({ role, content }) => ({ role, content: content.slice(0, 1500) }));
    this.api.ask(history).subscribe({
      next: ({ reply, steps, proposal }) => {
        this.busy.set(false);
        this.add({ role: 'assistant', content: reply, steps, proposal });
      },
      error: (err: Error) => {
        this.busy.set(false);
        this.add({ role: 'assistant', content: err.message, failed: true });
      },
    });
  }

  /** The agent only prepares. This click sends the same request as the Leave page would. */
  protected confirm(message: Message, p: Proposal) {
    this.busy.set(true);
    const request =
      p.kind === 'request_leave'
        ? this.api.requestLeave({
            type: p.type,
            start_date: p.start_date,
            end_date: p.end_date,
            reason: p.reason,
          })
        : this.api.decideLeave(p.request_id, p.approve);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.finish(
          message,
          p.kind === 'request_leave'
            ? 'Sent to your manager.'
            : p.approve
              ? 'Approved.'
              : 'Rejected.',
        );
        this.changes.leaveChanged();
      },
      error: (err: Error) => {
        this.busy.set(false);
        this.finish(message, err.message);
      },
    });
  }

  protected finish(message: Message, outcome: string) {
    this.messages.update((list) => list.map((m) => (m === message ? { ...m, outcome } : m)));
  }

  protected title = (p: Proposal) =>
    p.kind === 'request_leave'
      ? `Request ${p.type_name.toLowerCase()}`
      : `${p.approve ? 'Approve' : 'Reject'} ${p.employee_name}'s ${p.type_name.toLowerCase()}`;
  protected range = (p: Proposal) => formatRange(p.start_date, p.end_date);

  private add(message: Message) {
    this.messages.update((list) => [...list, message]);
    setTimeout(() => this.log()?.nativeElement.scrollTo?.({ top: 1e6, behavior: 'smooth' }));
  }
}
