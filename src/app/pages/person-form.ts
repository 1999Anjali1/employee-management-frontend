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
import { NgIcon } from '@ng-icons/core';
import { catchError, debounceTime, map, of, startWith } from 'rxjs';
import { Api } from '../core/api';
import { ApiError } from '../core/api.interceptor';
import { loader } from '../core/loader';
import { Employee, EmployeeInput } from '../core/models';
import { State } from '../ui/bits';
import { MoneyPipe } from '../ui/pipes';
import { Toast } from '../ui/toasts';

type Field = keyof EmployeeInput;

@Component({
  selector: 'app-person-form',
  imports: [ReactiveFormsModule, RouterLink, NgIcon, State, MoneyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      [routerLink]="id() ? ['/people', id()] : '/people'"
      class="link mb-5 inline-flex items-center gap-1.5 text-sm"
      ><ng-icon name="heroArrowLeft" />Back</a
    >
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1>{{ id() ? 'Edit employee' : 'Add employee' }}</h1>
      @if (!id()) {
        <label
          class="btn focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
          >{{ reading() ? 'Reading the CV…' : 'Fill in from a CV (PDF)'
          }}<input
            type="file"
            accept="application/pdf"
            class="sr-only"
            [disabled]="reading()"
            (change)="readResume($any($event.target))"
        /></label>
      }
    </header>
    @if (id() && !person.data()) {
      <div class="card">
        <app-state
          [loading]="person.loading()"
          [error]="person.error()"
          (retry)="person.reload()"
        />
      </div>
    } @else {
      <form class="card max-w-3xl p-6" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="grid gap-5 sm:grid-cols-2">
          @for (f of fields; track f.name) {
            <div>
              <label class="label" [for]="f.name">{{ f.label }}</label>
              @if (f.name === 'manager_id') {
                <select class="input" id="manager_id" formControlName="manager_id">
                  <option value="">None</option>
                  @for (m of managers(); track m.id) {
                    <option [value]="m.id">
                      {{ m.first_name }} {{ m.last_name }}, {{ m.position }}
                    </option>
                  }
                </select>
              } @else {
                <input
                  class="input"
                  [id]="f.name"
                  [type]="f.type"
                  [formControlName]="f.name"
                  [attr.list]="f.name === 'department' ? 'departments' : null"
                  [attr.aria-invalid]="!!errorOf(f.name)"
                  [attr.aria-describedby]="errorOf(f.name) ? f.name + '-error' : null"
                  autocomplete="off"
                />
              }
              @if (errorOf(f.name); as message) {
                <p class="field-error" [id]="f.name + '-error'">{{ message }}</p>
              }
              @if (f.name === 'salary' && band.data(); as b) {
                <p class="mt-1.5 text-sm text-muted">
                  {{ b.basis === 'position' ? 'Same job title' : 'This department' }} ({{
                    b.people
                  }}): {{ b.min | money }} to {{ b.max | money }}, middle {{ b.median | money }}
                </p>
              }
            </div>
          }
        </div>
        <datalist id="departments">
          @for (d of departments(); track d) {
            <option [value]="d"></option>
          }
        </datalist>
        <div class="mt-7 flex gap-2">
          <button class="btn btn-main" [disabled]="busy()">
            {{ busy() ? 'Saving…' : 'Save' }}</button><a
            class="btn"
            [routerLink]="id() ? ['/people', id()] : '/people'"
            >Cancel</a
          >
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
  protected readonly fields: { name: Field; label: string; type: string }[] = [
    { name: 'first_name', label: 'First name', type: 'text' },
    { name: 'last_name', label: 'Last name', type: 'text' },
    { name: 'email', label: 'Work email', type: 'email' },
    { name: 'phone', label: 'Phone', type: 'tel' },
    { name: 'department', label: 'Department', type: 'text' },
    { name: 'position', label: 'Job title', type: 'text' },
    { name: 'manager_id', label: 'Manager', type: 'select' },
    { name: 'hire_date', label: 'Joined on', type: 'date' },
    { name: 'salary', label: 'Monthly salary (QAR)', type: 'number' },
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
  protected readonly managers = computed(() => this.everyone().filter((e) => e.id !== this.id()));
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
      const first = this.fields.find((f) => this.form.controls[f.name].invalid);
      return document.getElementById(first!.name)?.focus();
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
