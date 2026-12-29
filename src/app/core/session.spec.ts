import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import { ApiError, apiInterceptor } from './api.interceptor';
import { roles, signedIn } from './guards';
import { User } from './models';
import { Session } from './session';

@Component({ template: 'page' })
class Page {}
const user: User = {
  id: 1,
  name: 'Omar',
  email: 'o@example.com',
  role: 'employee',
  employee_id: 4,
  is_demo: false,
};

describe('session', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Page },
          { path: 'leave', component: Page, canActivate: [signedIn] },
          { path: 'activity', component: Page, canActivate: [signedIn, roles('admin')] },
          { path: '', component: Page },
        ]),
      ],
    }),
  );

  it('sends a visitor to sign in, and remembers where they wanted to go', async () => {
    const harness = await RouterTestingHarness.create();
    const done = harness.navigateByUrl('/leave');
    await new Promise((resolve) => setTimeout(resolve)); // the router starts its guards a moment later
    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/me')
      .flush({ error: 'Please sign in.' }, { status: 401, statusText: '' });
    await done;
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fleave');
  });

  it('keeps an employee out of HR pages', async () => {
    TestBed.inject(Session).user.set(user);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/activity');
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('adds the app header, and turns server errors into messages for each field', () => {
    let error: ApiError | undefined;
    TestBed.inject(HttpClient)
      .post('/api/x', {})
      .subscribe({ error: (e) => (error = e) });
    const call = TestBed.inject(HttpTestingController).expectOne('/api/x');
    expect(call.request.headers.get('X-Requested-With')).toBe('ems-suite');
    call.flush(
      { error: 'Check the form.', fields: { email: 'Wrong.' } },
      { status: 400, statusText: '' },
    );
    expect(error?.message).toBe('Check the form.');
    expect(error?.fields).toEqual({ email: 'Wrong.' });
  });

  it('signs out when the session has ended', () => {
    const session = TestBed.inject(Session);
    session.user.set(user);
    TestBed.inject(HttpClient)
      .get('/api/leave')
      .subscribe({ error: () => undefined });
    TestBed.inject(HttpTestingController)
      .expectOne('/api/leave')
      .flush({}, { status: 401, statusText: '' });
    expect(session.user()).toBeNull();
  });
});
