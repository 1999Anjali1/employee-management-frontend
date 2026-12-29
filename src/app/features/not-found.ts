import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button, PageHeader } from '../shared';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, PageHeader, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header heading="This page does not exist" text="The link may be old or mistyped." />
    <a appButton variant="primary" icon="heroHome" routerLink="/">Go to Home</a>
  `,
})
export class NotFound {}
