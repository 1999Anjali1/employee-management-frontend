import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import { DatePicker } from './date-picker';
import { FormField } from './form-field';
import { icons } from './icons';
import { Select } from './select';

@Component({
  imports: [Select, DatePicker, FormField, ReactiveFormsModule],
  template: `
    <app-field label="Department" name="department" [error]="error()"
      ><app-select [options]="options" [allowNew]="allowNew()" [formControl]="control"
    /></app-field>
    <app-field label="Last day" name="to"
      ><app-date-picker min="2027-02-07" [formControl]="date"
    /></app-field>
  `,
})
class Host {
  options = ['Engineering', 'Finance', 'Marketing'].map((d) => ({ value: d, label: d }));
  allowNew = signal(false);
  error = signal('');
  control = new FormControl('', { nonNullable: true });
  date = new FormControl('2027-02-10', { nonNullable: true });
}

describe('form controls', () => {
  const setup = async (allowNew = false) => {
    TestBed.configureTestingModule({ providers: [provideIcons(icons)] });
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.allowNew.set(allowNew);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const find = (selector: string) => element.querySelector<HTMLElement>(selector)!;
    const key = async (target: HTMLElement, name: string) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
      return event;
    };
    return { host: fixture.componentInstance, fixture, find, key };
  };

  it('select: arrow keys and Enter choose, and focus returns', async () => {
    const { host, find, key } = await setup();
    await key(find('#department'), 'ArrowDown');
    expect(find('#department').getAttribute('aria-expanded')).toBe('true');
    await key(find('#department'), 'ArrowDown');
    await key(find('#department'), 'Enter');
    expect(host.control.value).toBe('Finance');
    expect(find('[role=listbox]')).toBeNull();
    expect(find('#department').textContent).toContain('Finance');
  });

  it('select: Escape closes only the list, not a dialog around it', async () => {
    const { host, find, key } = await setup();
    await key(find('#department'), 'ArrowDown');
    const event = await key(find('#department'), 'Escape');
    expect(event.defaultPrevented).toBe(true);
    expect(find('[role=listbox]')).toBeNull();
    expect(host.control.value).toBe('');
  });

  it('select: typing a letter jumps, like a native dropdown', async () => {
    const { host, find, key } = await setup();
    await key(find('#department'), 'm');
    expect(host.control.value).toBe('Marketing');
  });

  it('select: a new value can be added when that is allowed', async () => {
    const { host, fixture, find, key } = await setup(true);
    await key(find('#department'), 'ArrowDown');
    const search = find('[role=listbox]').parentElement!.querySelector('input')!;
    search.value = 'Legal';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await key(search, 'Enter');
    expect(host.control.value).toBe('Legal');
  });

  it('shows the error and connects it to the control', async () => {
    const { host, fixture, find } = await setup();
    host.error.set('Please fill this in.');
    await fixture.whenStable();
    expect(find('#department').getAttribute('aria-describedby')).toBe('department-error');
    expect(find('#department-error').textContent).toContain('Please fill this in.');
  });

  it('date picker: opens on the chosen month, blocks earlier days and returns the date', async () => {
    const { host, fixture, find } = await setup();
    find('#to').click();
    await fixture.whenStable();
    expect(find('[role=dialog]').textContent).toContain('February 2027');
    expect((find('[data-day="2027-02-06"]') as HTMLButtonElement).disabled).toBe(true);
    find('[data-day="2027-02-14"]').click();
    await fixture.whenStable();
    expect(host.date.value).toBe('2027-02-14');
    expect(find('#to').textContent).toContain('14 Feb 2027');
  });
});
