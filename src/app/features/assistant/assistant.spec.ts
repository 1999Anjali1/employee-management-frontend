import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { of } from 'rxjs';
import { Api } from '../../core/api';
import { icons } from '../../shared/icons';
import { AssistantPanel } from '../../core/assistant-panel';
import { Assistant } from './assistant';

describe('Assistant', () => {
  it('sends a proposed leave request only after Confirm', async () => {
    const proposal = {
      kind: 'request_leave',
      type: 'annual',
      type_name: 'Annual leave',
      start_date: '2027-03-07',
      end_date: '2027-03-09',
      reason: '',
      days: 3,
      remaining_after: 18,
    };
    const api = {
      ask: vi.fn(() =>
        of({
          reply: 'Please check.',
          steps: ['Prepared a leave request'],
          mode: 'basic',
          proposal,
        }),
      ),
      requestLeave: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [provideIcons(icons), { provide: Api, useValue: api }],
    });
    const fixture = TestBed.createComponent(Assistant);
    const press = async (text: string) => {
      await fixture.whenStable();
      [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
        .find((b) => b.textContent?.includes(text))!
        .click();
      await fixture.whenStable();
    };
    TestBed.inject(AssistantPanel).open.set(true);
    await press('Who is away next week?');
    expect(fixture.nativeElement.textContent).toContain('3 working days');
    expect(api.requestLeave).not.toHaveBeenCalled();
    await press('Confirm');
    expect(api.requestLeave).toHaveBeenCalledWith({
      type: 'annual',
      start_date: '2027-03-07',
      end_date: '2027-03-09',
      reason: '',
    });
    expect(fixture.nativeElement.textContent).toContain('Sent to your manager.');
  });
});
