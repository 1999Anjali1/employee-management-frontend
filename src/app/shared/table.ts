import { Directive } from '@angular/core';

/** Shared spacing and lines for data tables: `<table appTable>` */
@Directive({
  selector: 'table[appTable]',
  host: {
    class:
      'w-full text-left text-sm max-sm:[&_td]:px-3.5 max-sm:[&_th]:px-3.5 [&_td]:border-t [&_td]:border-line sm:[&_td]:px-5 [&_td]:py-3.5 [&_td]:align-middle [&_th]:bg-canvas/70 sm:[&_th]:px-5 [&_th]:py-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:text-muted [&_tbody_tr]:transition-colors [&_tbody_tr]:hover:bg-brand-soft/40',
  },
})
export class Table {}
