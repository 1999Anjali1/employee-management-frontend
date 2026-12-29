import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, map, of, startWith } from 'rxjs';
import { Api } from '../core/api';
import { ApiError } from '../core/api.interceptor';
import { loader } from '../core/loader';
import { Employee, EmployeeInput } from '../core/models';

type Field = keyof EmployeeInput;
import {
  Button,
  Card,
  DatePicker,
  FormField,
  Input,
  PageHeader,
  Select,
  State,
  Toast,
} from '../shared';

@Component({
  selector: 'app-person-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Button,
    Card,
    DatePicker,
    FormField,
    Input,
    PageHeader,
    Select,
    State,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      [back]="id() ? ['/people', id()] : '/people'"
      [heading]="id() ? 'Edit employee' : 'Add employee'"
    >
      @if (!id()) {
        <label
          appButton
          icon="heroArrowUpTray"
          class="focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
          [loading]="reading()"
          >{{ reading() ? 'Reading the CV…' : 'Fill in from a CV (PDF)'
          }}<input
            type="file"
            accept="application/pdf"
            class="sr-only"
            [disabled]="reading()"
            (change)="readResume($any($event.target))"
        /></label>
      }
    </app-page-header>
    @if (id() && !person.data()) {
      <app-card
        ><app-state [loading]="person.loading()" [error]="person.error()" (retry)="person.reload()"
      /></app-card>
    } @else {
      <form class="max-w-3xl space-y-6" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <app-card heading="Personal details" [padded]="true">
          <div class="grid gap-5 sm:grid-cols-2">
            <app-field label="First name" name="first_name" [error]="errorOf('first_name')"
              ><input appInput autocomplete="off" formControlName="first_name"
            /></app-field>
            <app-field label="Last name" name="last_name" [error]="errorOf('last_name')"
              ><input appInput autocomplete="off" formControlName="last_name"
            /></app-field>
            <app-field label="Work email" name="email" [error]="errorOf('email')"
              ><input appInput type="email" autocomplete="off" formControlName="email"
            /></app-field>
            <app-field label="Phone" name="phone" [error]="errorOf('phone')"
              ><input appInput type="tel" autocomplete="off" formControlName="phone"
            /></app-field>
          </div>
        </app-card>
        <app-card heading="Job" [padded]="true">
          <div class="grid gap-5 sm:grid-cols-2">
            <app-field label="Department" name="department" [error]="errorOf('department')"
              ><app-select
                placeholder="Choose or type a new one"
                [allowNew]="true"
                [options]="departmentOptions()"
                formControlName="department"
            /></app-field>
            <app-field label="Job title" name="position" [error]="errorOf('position')"
              ><input appInput autocomplete="off" formControlName="position"
            /></app-field>
            <app-field label="Manager" name="manager_id" [error]="errorOf('manager_id')"
              ><app-select [options]="managerOptions()" formControlName="manager_id"
            /></app-field>
            <app-field label="Joined on" name="hire_date" [error]="errorOf('hire_date')"
              ><app-date-picker formControlName="hire_date"
            /></app-field>
            <app-field
              label="Monthly salary (QAR)"
              name="salary"
              [error]="errorOf('salary')"
              [hint]="bandText()"
              ><input appInput type="number" min="0" inputmode="numeric" formControlName="salary"
            /></app-field>
          </div>
        </app-card>
        <div class="flex gap-2.5">
          <button appButton variant="primary" [loading]="busy()">Save employee</button
          ><a appButton [routerLink]="id() ? ['/people', id()] : '/people'">Cancel</a>
        </div>
      </form>
    }
  `,
})
export class PersonForm {
  readonly idParam = input<string | undefined>(undefined, { alias: 'id' });
  protected readonly id = computed(() => (this.idParam() ? Number(this.idParam()) : null));
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly fields: Field[] = [
    'first_name',
    'last_name',
    'email',
    'phone',
    'department',
    'position',
    'manager_id',
    'hire_date',
    'salary',
  ];
  protected readonly form = inject(NonNullableFormBuilder).group({
    first_name: ['', Validators.required],
    last_name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    department: ['', Validators.required],
    position: ['', Validators.required],
    salary: ['', [Validators.required, Validators.min(0)]],
    hire_date: ['', Validators.required],
    manager_id: '',
  });
  protected readonly busy = signal(false);
  protected readonly reading = signal(false);
  private readonly submitted = signal(false);
  private readonly serverErrors = signal<Record<string, string>>({});
  private readonly value = toSignal(
    this.form.valueChanges.pipe(debounceTime(300), startWith(null)),
  );
  protected readonly departments = toSignal(this.api.departments(), {
    initialValue: [] as string[],
  });
  private readonly everyone = toSignal(
    this.api.employees({ pageSize: 100 }).pipe(map((p) => p.items)),
    { initialValue: [] as Employee[] },
  );
  protected readonly departmentOptions = computed(() =>
    this.departments().map((d) => ({ value: d, label: d })),
  );
  protected readonly managerOptions = computed(() => [
    { value: '', label: 'None' },
    ...this.everyone()
      .filter((e) => e.id !== this.id())
      .map((e) => ({
        value: String(e.id),
        label: `${e.first_name} ${e.last_name}`,
        hint: e.position ?? '',
      })),
  ]);
  protected readonly person = loader(() =>
    this.id() ? this.api.employee(this.id()!) : of(undefined),
  );
  private readonly job = computed(() =>
    JSON.stringify([this.value()?.department ?? '', this.value()?.position ?? '']),
  );
  protected readonly band = loader(() => {
    const [department, position] = JSON.parse(this.job()) as string[];
    return department
      ? this.api.salaryBand(department, position).pipe(catchError(() => of(null)))
      : of(null);
  });

  protected readonly bandText = computed(() => {
    const b = this.band.data();
    if (!b) return '';
    const money = (n: number) => n.toLocaleString('en-US');
    return `${b.basis === 'position' ? 'Same job title' : 'This department'} (${b.people} people): ${money(b.min)} to ${money(b.max)}, middle ${money(b.median)}`;
  });

  constructor() {
    effect(() => {
      const e = this.person.data();
      if (e)
        this.form.patchValue({
          ...e,
          department: e.department ?? '',
          position: e.position ?? '',
          phone: e.phone ?? '',
          salary: String(e.salary ?? ''),
          hire_date: e.hire_date ?? '',
          manager_id: String(e.manager_id ?? ''),
        });
    });
  }

  protected errorOf(name: Field): string {
    this.value(); // read again after each change
    const server = this.serverErrors()[name];
    if (server) return server;
    const control = this.form.controls[name];
    if (control.valid || !(this.submitted() || control.touched)) return '';
    return control.hasError('email')
      ? 'Enter a valid email address.'
      : control.hasError('min')
        ? 'This cannot be negative.'
        : 'Please fill this in.';
  }

  protected save() {
    this.submitted.set(true);
    this.serverErrors.set({});
    if (this.form.invalid) {
      const first = this.fields.find((name) => this.form.controls[name].invalid);
      return document.getElementById(first!)?.focus();
    }
    this.busy.set(true);
    const v = this.form.getRawValue();
    this.api
      .saveEmployee(this.id(), {
        ...v,
        salary: Number(v.salary),
        manager_id: v.manager_id ? Number(v.manager_id) : null,
      })
      .subscribe({
        next: (e) => {
          this.toast.show(`${e.first_name} ${e.last_name} was saved.`);
          this.router.navigate(['/people', e.id]);
        },
        error: (err: ApiError) => {
          this.busy.set(false);
          this.serverErrors.set(err.fields);
          this.toast.error(err);
        },
      });
  }

  protected readResume(box: HTMLInputElement) {
    const file = box.files?.[0];
    if (!file) return;
    this.reading.set(true);
    this.api.readResume(file).subscribe({
      next: (found) => {
        this.reading.set(false);
        this.form.patchValue(Object.fromEntries(Object.entries(found).filter(([, v]) => v)));
        this.toast.show('Filled in from the CV. Please check it before you save.');
      },
      error: (err: Error) => {
        this.reading.set(false);
        this.toast.error(err);
      },
    });
    box.value = '';
  }
}
