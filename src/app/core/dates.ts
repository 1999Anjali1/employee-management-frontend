/** Date helpers on 'YYYY-MM-DD' strings, in UTC, so no time zone can shift a day. */
const parse = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const addDays = (iso: string, days: number) =>
  new Date(parse(iso).getTime() + days * 86400000).toISOString().slice(0, 10);
export const isWeekend = (iso: string) => [5, 6].includes(parse(iso).getUTCDay()); // Friday and Saturday
export const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Qatar' }).format(new Date());

const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
export const formatDate = (iso: string) => long.format(parse(iso));
export const formatShort = (iso: string) => short.format(parse(iso));
export const formatRange = (from: string, to: string) =>
  from === to
    ? formatDate(from)
    : `${from.slice(0, 4) === to.slice(0, 4) ? formatShort(from) : formatDate(from)} – ${formatDate(to)}`;
export const weekday = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'narrow', timeZone: 'UTC' }).format(parse(iso));
