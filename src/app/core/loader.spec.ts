import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { loader } from './loader';

describe('loader', () => {
  it('drops the answer to an older question', () => {
    const page = signal(1);
    const answers: Record<number, Subject<string>> = { 1: new Subject(), 2: new Subject() };
    const list = TestBed.runInInjectionContext(() => loader(() => answers[page()]));
    TestBed.tick();
    page.set(2);
    TestBed.tick();
    answers[2].next('second');
    answers[1].next('first, but late');
    expect(list.data()).toBe('second');
  });

  it('shows an error and can try again', () => {
    let fail = true;
    const ok = new Subject<string>();
    const list = TestBed.runInInjectionContext(() =>
      loader(() => (fail ? throwError(() => new Error('No connection')) : ok)),
    );
    TestBed.tick();
    expect(list.error()).toBe('No connection');
    expect(list.loading()).toBe(false);
    fail = false;
    list.reload();
    TestBed.tick();
    ok.next('data');
    expect(list.error()).toBe('');
    expect(list.data()).toBe('data');
  });
});
