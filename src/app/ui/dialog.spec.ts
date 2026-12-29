import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Dialog } from './dialog';

@Component({
  imports: [Dialog, FormsModule],
  template: `<app-dialog heading="Test" (closed)="closed.set(true)"
    ><form (ngSubmit)="sent.set(true)"><button>Send</button></form></app-dialog
  >`,
})
class Host {
  closed = signal(false);
  sent = signal(false);
}

describe('Dialog', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return { host: fixture.componentInstance, element: fixture.nativeElement as HTMLElement };
  };

  it('does not cancel clicks inside it (this once broke every submit button)', async () => {
    const { host, element } = await setup();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    element.querySelector<HTMLButtonElement>('form button')!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(host.sent()).toBe(true);
    expect(host.closed()).toBe(false);
  });

  it('closes when the area outside is clicked', async () => {
    const { host, element } = await setup();
    element.querySelector('dialog')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(host.closed()).toBe(true);
  });
});
