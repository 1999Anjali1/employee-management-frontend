import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { of } from 'rxjs';
import { Api } from '../core/api';
import { ApiError } from '../core/api.interceptor';
import { loader } from '../core/loader';
import { Role, StaffDocument } from '../core/models';
import { Session } from '../core/session';
import { Avatar, State, Status } from '../ui/bits';
import { Dialog } from '../ui/dialog';
import { DayPipe, DaysPipe, MoneyPipe } from '../ui/pipes';
import { Toast } from '../ui/toasts';

@Component({
  selector: 'app-person',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgIcon,
    Avatar,
    State,
    Status,
    Dialog,
    DayPipe,
    DaysPipe,
    MoneyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/people" class="link mb-5 inline-flex items-center gap-1.5 text-sm"
      ><ng-icon name="heroArrowLeft" />People</a
    >
    @if (person.data(); as e) {
      <header class="mb-6 flex flex-wrap items-center gap-4">
        <app-avatar [name]="name()" size="size-14 text-lg" />
        <div class="min-w-52 flex-1">
          <h1>{{ name() }}</h1>
          <p class="text-muted">{{ e.position }}, {{ e.department }}</p>
        </div>
        @if (admin()) {
          @if (e.archived_at) {
            <button type="button" class="btn" (click)="restore()">Restore</button>
          } @else {
            <a class="btn" [routerLink]="['/people', e.id, 'edit']">Edit</a>
            @if (e.id !== myId()) {
              <button type="button" class="btn btn-bad" (click)="open.set('archive')">
                Archive
              </button>
            }
          }
        }
      </header>
      @if (e.archived_at) {
        <p class="mb-5 rounded-lg bg-warn-soft px-4 py-3 text-sm text-warn">
          This employee is archived. They cannot sign in, and their history is kept.
        </p>
      }

      <div class="grid items-start gap-5 lg:grid-cols-3">
        <section class="card lg:col-span-2">
          <h2 class="border-b border-line px-5 py-4">Details</h2>
          <dl class="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2">
            <div>
              <dt class="text-sm text-muted">Email</dt>
              <dd>
                <a class="link" [href]="'mailto:' + e.email">{{ e.email }}</a>
              </dd>
            </div>
            @if ('phone' in e) {
              <div>
                <dt class="text-sm text-muted">Phone</dt>
                <dd>{{ e.phone ?? 'Not set' }}</dd>
              </div>
            }
            <div>
              <dt class="text-sm text-muted">Manager</dt>
              <dd>
                @if (e.manager_id) {
                  <a class="link" [routerLink]="['/people', e.manager_id]">{{ e.manager_name }}</a>
                } @else {
                  None
                }
              </dd>
            </div>
            <div>
              <dt class="text-sm text-muted">Joined</dt>
              <dd>{{ e.hire_date | day }}</dd>
            </div>
            @if ('salary' in e) {
              <div>
                <dt class="text-sm text-muted">
                  Monthly salary (only HR and {{ e.id === myId() ? 'you' : 'this person' }} can see
                  it)
                </dt>
                <dd class="font-medium">{{ e.salary | money }}</dd>
              </div>
            }
          </dl>
        </section>

        <div class="space-y-5">
          @if (showDocuments()) {
            <section class="card">
              <div class="flex items-center justify-between border-b border-line py-3 pr-3 pl-5">
                <h2>Documents</h2>
                @if (admin() && !e.archived_at) {
                  <button type="button" class="btn btn-small" (click)="editDocument()">Add</button>
                }
              </div>
              <ul class="divide-y divide-line">
                @for (d of documents.data(); track d.id) {
                  <li class="px-5 py-3 text-sm">
                    <div class="flex items-center justify-between gap-3">
                      <span class="font-medium"
                        >{{ d.type_name }}
                        @if (d.last_four) {
                          <span class="font-normal text-muted"> ending {{ d.last_four }}</span>
                        }</span
                      ><app-status
                        [value]="d.status"
                        [text]="d.days_left < 0 ? 'Expired' : (d.days_left | days)"
                      />
                    </div>
                    <p class="text-muted">
                      Expires {{ d.expiry_date | day }}
                      @if (admin()) {
                        <button
                          type="button"
                          class="link ml-2"
                          [attr.aria-label]="'Renew ' + d.type_name"
                          (click)="editDocument(d)"
                        >
                          Renew
                        </button>
                      }
                    </p>
                  </li>
                } @empty {
                  <li>
                    <app-state
                      [loading]="documents.loading()"
                      [error]="documents.error()"
                      empty="No documents yet."
                      (retry)="documents.reload()"
                    />
                  </li>
                }
              </ul>
            </section>
          }
          @if (admin() && !e.archived_at) {
            <section class="card p-5">
              <h2>Access to EMS Suite</h2>
              @if (e.account_role) {
                <label class="label mt-3" for="role">Role</label>
                <select
                  id="role"
                  class="input"
                  [disabled]="e.id === myId()"
                  (change)="changeRole($any($event.target))"
                >
                  @for (r of roles; track r.value) {
                    <option [value]="r.value" [selected]="r.value === e.account_role">
                      {{ r.name }}
                    </option>
                  }
                </select>
              } @else {
                <p class="mt-1 mb-4 text-sm text-muted">This person has no account yet.</p>
                <button type="button" class="btn btn-small" (click)="open.set('invite')">
                  Give access
                </button>
              }
            </section>
          }
        </div>
      </div>

      @if (open() === 'archive') {
        <app-dialog [heading]="'Archive ' + name() + '?'" (closed)="open.set(null)">
          <p class="text-muted">
            They can no longer sign in, and their pending leave is cancelled. Their history is kept,
            and you can restore them later.
          </p>
          <div class="mt-6 flex justify-end gap-2">
            <button type="button" class="btn" (click)="open.set(null)">Cancel</button
            ><button type="button" class="btn btn-main" (click)="archive()">Archive</button>
          </div>
        </app-dialog>
      }
      @if (open() === 'invite') {
        <app-dialog [heading]="'Give ' + e.first_name + ' access'" (closed)="open.set(null)">
          @if (link(); as url) {
            <p class="mb-3 text-muted">
              Email is not set up, so please send this link yourself. It works once, for 3 days.
            </p>
            <input
              class="input"
              readonly
              aria-label="Invite link"
              [value]="url"
              (focus)="$any($event.target).select()"
            />
          } @else {
            <label class="label" for="new-role">Role</label>
            <select #role id="new-role" class="input">
              @for (r of roles; track r.value) {
                <option [value]="r.value">{{ r.name }}</option>
              }
            </select>
            <p class="mt-2 text-sm text-muted">
              They choose their own password through a one-time link.
            </p>
            <div class="mt-6 flex justify-end gap-2">
              <button type="button" class="btn" (click)="open.set(null)">Cancel</button
              ><button type="button" class="btn btn-main" (click)="invite($any(role.value))">
                Send invite
              </button>
            </div>
          }
        </app-dialog>
      }
      @if (open() === 'document') {
        <app-dialog heading="Save document" (closed)="open.set(null)">
          <form [formGroup]="form" (ngSubmit)="saveDocument()" class="space-y-4">
            <div>
              <label class="label" for="type">Type</label
              ><select id="type" class="input" formControlName="type">
                @for (t of types; track t.value) {
                  <option [value]="t.value">{{ t.name }}</option>
                }
              </select>
            </div>
            <div>
              <label class="label" for="last">Last 4 characters (optional)</label
              ><input id="last" class="input" maxlength="4" formControlName="last_four" />
              <p class="mt-1.5 text-sm text-muted">The full number is never stored.</p>
            </div>
            <div>
              <label class="label" for="expiry">Expiry date</label
              ><input id="expiry" type="date" class="input" formControlName="expiry_date" />
            </div>
            @if (error()) {
              <p class="field-error" role="alert">{{ error() }}</p>
            }
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" class="btn" (click)="open.set(null)">Cancel</button
              ><button class="btn btn-main">Save</button>
            </div>
          </form>
        </app-dialog>
      }
    } @else {
      <div class="card">
        <app-state
          [loading]="person.loading()"
          [error]="person.error()"
          (retry)="person.reload()"
        />
      </div>
    }
  `,
})
export class Person {
  readonly id = input.required({ transform: numberAttribute });
  private readonly api = inject(Api);
  private readonly session = inject(Session);
  private readonly toast = inject(Toast);
  protected readonly admin = this.session.isAdmin;
  protected readonly myId = computed(() => this.session.user()?.employee_id ?? null);
  protected readonly showDocuments = computed(() => this.admin() || this.id() === this.myId());
  protected readonly person = loader(() => this.api.employee(this.id()));
  protected readonly documents = loader(() =>
    this.showDocuments()
      ? this.api.documents({ employee_id: this.id() })
      : of([] as StaffDocument[]),
  );
  protected readonly name = computed(
    () => `${this.person.data()?.first_name} ${this.person.data()?.last_name}`,
  );
  protected readonly open = signal<'archive' | 'invite' | 'document' | null>(null);
  protected readonly link = signal('');
  protected readonly error = signal('');
  protected readonly roles = [
    { value: 'employee', name: 'Employee' },
    { value: 'manager', name: 'Manager' },
    { value: 'admin', name: 'HR admin' },
  ];
  protected readonly types = [
    { value: 'qid', name: 'QID' },
    { value: 'passport', name: 'Passport' },
    { value: 'visa', name: 'Visa' },
    { value: 'health_card', name: 'Health card' },
    { value: 'contract', name: 'Contract' },
  ];
  protected readonly form = inject(NonNullableFormBuilder).group({
    type: 'qid',
    last_four: '',
    expiry_date: ['', Validators.required],
  });

  protected archive() {
    this.open.set(null);
    this.api.archive(this.id()).subscribe({
      next: () => this.saved(`${this.name()} was archived.`),
      error: this.toast.error,
    });
  }
  protected restore() {
    this.api.restore(this.id()).subscribe({
      next: () => this.saved(`${this.name()} was restored.`),
      error: this.toast.error,
    });
  }
  protected invite(role: Role) {
    this.api.invite(this.id(), role).subscribe({
      next: ({ link }) => {
        if (link) this.link.set(link);
        else this.open.set(null);
        this.saved(link ? 'Account created.' : 'Invite sent.');
      },
      error: (err: Error) => {
        this.open.set(null);
        this.toast.error(err);
      },
    });
  }
  protected changeRole(select: HTMLSelectElement) {
    this.api.changeRole(this.id(), select.value as Role).subscribe({
      next: () => this.saved('Role changed.'),
      error: (err: Error) => {
        select.value = this.person.data()?.account_role ?? 'employee';
        this.toast.error(err);
      },
    });
  }
  protected editDocument(d?: StaffDocument) {
    this.error.set('');
    this.form.reset({ type: d?.type ?? 'qid', last_four: d?.last_four ?? '', expiry_date: '' });
    this.open.set('document');
  }
  protected saveDocument() {
    if (this.form.invalid) return this.error.set('Choose the expiry date.');
    this.api.saveDocument({ employee_id: this.id(), ...this.form.getRawValue() }).subscribe({
      next: () => {
        this.open.set(null);
        this.documents.reload();
        this.toast.show('Document saved.');
      },
      error: (err: ApiError) => this.error.set(err.message),
    });
  }
  private saved(message: string) {
    this.toast.show(message);
    this.person.reload();
  }
}
