import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api } from '../../core/api';
import { formatRange } from '../../core/dates';
import { Changes } from '../../core/changes';
import { Proposal } from '../../core/models';
import { Session } from '../../core/session';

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
import { AssistantPanel } from '../../core/assistant-panel';
import { Button, Input } from '../../shared';

@Component({
  selector: 'app-assistant',
  imports: [FormsModule, NgIcon, Button, Input],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'panel.open.set(false)' },
  template: `
    @if (panel.open()) {
      <section
        class="fixed inset-0 z-40 flex flex-col bg-white shadow-float sm:left-auto sm:w-[26rem] sm:border-l sm:border-line"
        aria-labelledby="assistant-title"
      >
        <header class="flex h-17 items-center justify-between border-b border-line pr-3 pl-5">
          <div class="flex items-center gap-3">
            <span
              class="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-xl text-brand"
              ><ng-icon name="heroChatBubbleLeftRight"
            /></span>
            <div>
              <h2 id="assistant-title" class="leading-tight font-semibold">Assistant</h2>
              <p class="text-xs text-muted">Sees only what your role allows</p>
            </div>
          </div>
          <button
            appButton
            variant="ghost"
            size="icon"
            icon="heroXMark"
            type="button"
            aria-label="Close assistant"
            (click)="panel.open.set(false)"
          ></button>
        </header>

        <div #log class="flex flex-1 flex-col gap-4 overflow-y-auto p-5" aria-live="polite">
          @if (!messages().length) {
            <p class="text-sm text-muted">
              Ask about leave, colleagues or document dates. I can also prepare a leave request for
              you.
            </p>
            <div class="space-y-2.5">
              @for (idea of ideas(); track idea) {
                <button
                  type="button"
                  class="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-line px-4 py-2.5 text-left text-sm font-medium shadow-card transition-colors hover:border-brand hover:bg-brand-soft"
                  (click)="ask(idea)"
                >
                  {{ idea }}<ng-icon name="heroChevronRight" class="shrink-0 text-muted" />
                </button>
              }
            </div>
          }
          @for (m of messages(); track $index) {
            @if (m.role === 'user') {
              <p
                class="ml-10 self-end rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm whitespace-pre-line text-white"
              >
                {{ m.content }}
              </p>
            } @else {
              <div class="mr-6 text-sm">
                @for (step of m.steps; track step) {
                  <p class="mb-1.5 flex items-center gap-1.5 text-xs text-muted">
                    <ng-icon name="heroCheckCircle" class="text-sm text-good" />{{ step }}
                  </p>
                }
                <p
                  dir="auto"
                  class="rounded-2xl rounded-bl-md px-4 py-3 whitespace-pre-line"
                  [class]="m.failed ? 'bg-bad-soft text-bad' : 'bg-canvas'"
                >
                  {{ m.content }}
                </p>
                @if (m.proposal; as p) {
                  <div class="mt-3 rounded-xl border border-line p-4 shadow-card">
                    <p class="font-semibold">{{ title(p) }}</p>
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
                      <div class="mt-4 flex gap-2">
                        <button
                          appButton
                          variant="primary"
                          size="sm"
                          type="button"
                          [disabled]="busy()"
                          (click)="confirm(m, p)"
                        >
                          Confirm
                        </button>
                        <button
                          appButton
                          size="sm"
                          type="button"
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
            <p class="flex items-center gap-2.5 text-sm text-muted" role="status">
              <span
                class="size-4 animate-spin rounded-full border-2 border-brand border-r-transparent"
              ></span
              >Working on it…
            </p>
          }
        </div>

        <form class="flex gap-2.5 border-t border-line p-4" (ngSubmit)="ask(text)">
          <input
            #box
            appInput
            id="question"
            aria-label="Your question"
            name="question"
            autocomplete="off"
            maxlength="1000"
            placeholder="Ask a question"
            [(ngModel)]="text"
          />
          <button
            appButton
            variant="primary"
            size="icon"
            icon="heroPaperAirplane"
            aria-label="Send"
            [disabled]="busy()"
          ></button>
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
  protected readonly panel = inject(AssistantPanel);
  protected readonly busy = signal(false);
  protected readonly messages = signal<Message[]>([]);
  protected readonly ideas = computed(() => IDEAS[this.session.user()?.role ?? 'employee']);
  protected text = '';

  constructor() {
    effect(() => {
      if (this.panel.open()) setTimeout(() => this.box()?.nativeElement.focus());
    });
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
