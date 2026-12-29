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
import { of } from 'rxjs';
import { Api } from '../core/api';
import { ApiError } from '../core/api.interceptor';
import { loader } from '../core/loader';
import { Role, StaffDocument } from '../core/models';
import { Session } from '../core/session';
import {
  Avatar,
  Button,
  Card,
  Confirm,
  DatePicker,
  DayPipe,
  DaysPipe,
  Dialog,
  FormField,
  Input,
  MoneyPipe,
  PageHeader,
  Select,
  State,
  Status,
  Toast,
} from '../shared';

@Component({
  selector: 'app-person',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Avatar,
    Button,
    Card,
    Confirm,
    DatePicker,
    Dialog,
    FormField,
    Input,
    PageHeader,
    Select,
    State,
    Status,
    DayPipe,
    DaysPipe,
    MoneyPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (person.data(); as e) {
      <app-page-header
        back="/people"
        backText="People"
        [heading]="name()"
        [text]="e.position + ', ' + e.department"
      >
        <app-avatar lead size="lg" [name]="name()" />
        @if (admin()) {
          @if (e.archived_at) {
            <button appButton variant="primary" type="button" (click)="restore()">Restore</button>
          } @else {
            <a appButton icon="heroPencilSquare" [routerLink]="['/people', e.id, 'edit']">Edit</a>
            @if (e.id !== myId()) {
              <button appButton variant="danger-soft" type="button" (click)="open.set('archive')">
                Archive
              </button>
            }
          }
        }
      </app-page-header>
      @if (e.archived_at) {
        <p class="mb-6 rounded-xl bg-warn-soft px-5 py-3.5 text-sm text-warn">
          This employee is archived. They cannot sign in, and their history is kept.
        </p>
      }

      <div class="grid items-start gap-6 lg:grid-cols-3">
        <app-card class="lg:col-span-2" heading="Details" [padded]="true">
          <dl class="grid gap-x-6 gap-y-6 sm:grid-cols-2">
            <div>
              <dt class="text-sm text-muted">Email</dt>
              <dd class="font-medium">
                <a class="text-brand hover:underline" [href]="'mailto:' + e.email">{{ e.email }}</a>
              </dd>
            </div>
            @if ('phone' in e) {
              <div>
                <dt class="text-sm text-muted">Phone</dt>
                <dd class="font-medium">{{ e.phone ?? 'Not set' }}</dd>
              </div>
            }
            <div>
              <dt class="text-sm text-muted">Manager</dt>
              <dd class="font-medium">
                @if (e.manager_id) {
                  <a class="text-brand hover:underline" [routerLink]="['/people', e.manager_id]">{{
                    e.manager_name
                  }}</a>
                } @else {
                  None
                }
              </dd>
            </div>
            <div>
              <dt class="text-sm text-muted">Joined</dt>
              <dd class="font-medium">{{ e.hire_date | day }}</dd>
            </div>
            @if ('salary' in e) {
              <div class="sm:col-span-2">
                <dt class="text-sm text-muted">Monthly salary</dt>
                <dd class="font-medium">{{ e.salary | money }}</dd>
                <dd class="text-xs text-muted">
                  Only HR and {{ e.id === myId() ? 'you' : 'this person' }} can see this.
                </dd>
              </div>
            }
          </dl>
        </app-card>

        <div class="space-y-6">
          @if (showDocuments()) {
            <app-card heading="Documents">
              @if (admin() && !e.archived_at) {
                <button
                  actions
                  appButton
                  variant="soft"
                  size="sm"
                  icon="heroPlus"
                  type="button"
                  (click)="editDocument()"
                >
                  Add
                </button>
              }
              <ul class="divide-y divide-line">
                @for (d of documents.data(); track d.id) {
                  <li class="px-5 py-3.5 text-sm">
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
                    <p class="mt-0.5 text-muted">
                      Expires {{ d.expiry_date | day }}
                      @if (admin() && !e.archived_at) {
                        <button
                          type="button"
                          class="ml-2 font-medium text-brand hover:underline"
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
                      icon="heroDocumentText"
                      [loading]="documents.loading()"
                      [error]="documents.error()"
                      empty="No documents yet."
                      (retry)="documents.reload()"
                    />
                  </li>
                }
              </ul>
            </app-card>
          }
          @if (admin() && !e.archived_at) {
            <app-card heading="Access to EMS Suite" [padded]="true">
              @if (e.account_role) {
                <app-field
                  label="Role"
                  name="role"
                  [hint]="e.id === myId() ? 'You cannot change your own role.' : ''"
                  ><app-select
                    [options]="roles"
                    [value]="e.account_role"
                    [disabled]="e.id === myId()"
                    (valueChange)="changeRole($event)"
                /></app-field>
              } @else {
                <p class="mb-4 text-sm text-muted">This person has no account yet.</p>
                <button appButton variant="soft" type="button" (click)="open.set('invite')">
                  Give access
                </button>
              }
            </app-card>
          }
        </div>
      </div>

      @if (open() === 'archive') {
        <app-confirm
          [heading]="'Archive ' + name() + '?'"
          confirmText="Archive"
          (cancelled)="open.set(null)"
          (confirmed)="archive()"
          >They can no longer sign in, and their pending leave is cancelled. Their history is kept,
          and you can restore them later.</app-confirm
        >
      }
      @if (open() === 'invite') {
        <app-dialog [heading]="'Give ' + e.first_name + ' access'" (closed)="open.set(null)">
          @if (link(); as url) {
            <app-field
              label="Invite link"
              name="link"
              hint="Email is not set up, so please send this link yourself. It works once, for 3 days."
              ><input appInput readonly [value]="url" (focus)="$any($event.target).select()"
            /></app-field>
          } @else {
            <app-field
              label="Role"
              name="new-role"
              hint="They choose their own password through a one-time link."
              ><app-select [options]="roles" [(value)]="newRole"
            /></app-field>
            <div class="mt-6 flex justify-end gap-2.5">
              <button appButton type="button" (click)="open.set(null)">Cancel</button
              ><button appButton variant="primary" type="button" (click)="invite($any(newRole()))">
                Send invite
              </button>
            </div>
          }
        </app-dialog>
      }
      @if (open() === 'document') {
        <app-dialog heading="Save document" (closed)="open.set(null)">
          <form [formGroup]="form" (ngSubmit)="saveDocument()" class="space-y-5">
            <app-field label="Type" name="type"
              ><app-select [options]="types" formControlName="type"
            /></app-field>
            <app-field
              label="Last 4 characters"
              name="last"
              hint="The full number is never stored."
              [optional]="true"
              ><input appInput maxlength="4" formControlName="last_four"
            /></app-field>
            <app-field label="Expiry date" name="expiry" [error]="error()"
              ><app-date-picker formControlName="expiry_date"
            /></app-field>
            <div class="flex justify-end gap-2.5 pt-1">
              <button appButton type="button" (click)="open.set(null)">Cancel</button
              ><button appButton variant="primary">Save</button>
            </div>
          </form>
        </app-dialog>
      }
    } @else {
      <app-card
        ><app-state [loading]="person.loading()" [error]="person.error()" (retry)="person.reload()"
      /></app-card>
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
  protected readonly newRole = signal('employee');
  protected readonly error = signal('');
  protected readonly roles = [
    { value: 'employee', label: 'Employee', hint: 'Own leave and documents' },
    { value: 'manager', label: 'Manager', hint: 'Also decides leave for the team' },
    { value: 'admin', label: 'HR admin', hint: 'Manages people, documents and access' },
  ];
  protected readonly types = [
    { value: 'qid', label: 'QID' },
    { value: 'passport', label: 'Passport' },
    { value: 'visa', label: 'Visa' },
    { value: 'health_card', label: 'Health card' },
    { value: 'contract', label: 'Contract' },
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
  protected changeRole(role: string) {
    this.api.changeRole(this.id(), role as Role).subscribe({
      next: () => this.saved('Role changed.'),
      error: (err: Error) => {
        this.person.reload();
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
