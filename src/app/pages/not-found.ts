import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>This page does not exist</h1>
    <p class="mt-2 mb-5 text-muted">The link may be old or mistyped.</p>
    <a class="btn" routerLink="/">Go to Home</a>`,
})
export class NotFound {}
