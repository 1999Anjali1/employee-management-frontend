import { Pipe, PipeTransform } from '@angular/core';
import { formatDate, formatRange } from '../core/dates';

@Pipe({ name: 'day' })
export class DayPipe implements PipeTransform {
  transform = (iso: string | null | undefined) => (iso ? formatDate(iso) : 'Not set');
}
@Pipe({ name: 'range' })
export class RangePipe implements PipeTransform {
  transform = (item: { start_date: string; end_date: string }) =>
    formatRange(item.start_date, item.end_date);
}
@Pipe({ name: 'days' })
export class DaysPipe implements PipeTransform {
  transform = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;
}
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform = (n: number | null | undefined) =>
    n == null ? 'Not set' : `QAR ${n.toLocaleString('en-US')}`;
}
