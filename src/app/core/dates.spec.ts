import { addDays, formatRange, isWeekend } from './dates';

describe('dates', () => {
  it('counts across months and leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('knows the weekend in Qatar', () => {
    expect(['2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'].map(isWeekend)).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });
  it('writes the year twice only when it changes', () => {
    expect(formatRange('2027-01-03', '2027-01-03')).toBe('3 Jan 2027');
    expect(formatRange('2027-01-03', '2027-02-04')).toBe('3 Jan – 4 Feb 2027');
    expect(formatRange('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 – 2 Jan 2027');
  });
});
