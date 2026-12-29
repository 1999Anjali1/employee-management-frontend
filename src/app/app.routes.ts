import { Routes } from '@angular/router';
import { guestOnly, roles, signedIn } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestOnly],
    loadComponent: () => import('./features/login').then((m) => m.Login),
  },
  {
    path: 'forgot-password',
    title: 'Reset your password',
    loadComponent: () => import('./features/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    title: 'Choose a password',
    loadComponent: () => import('./features/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('./features/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Home',
        loadComponent: () => import('./features/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'people',
        title: 'People',
        loadComponent: () => import('./features/people').then((m) => m.People),
      },
      {
        path: 'people/new',
        title: 'Add employee',
        canActivate: [roles('admin')],
        loadComponent: () => import('./features/person-form').then((m) => m.PersonForm),
      },
      {
        path: 'people/:id',
        title: 'Employee',
        loadComponent: () => import('./features/person').then((m) => m.Person),
      },
      {
        path: 'people/:id/edit',
        title: 'Edit employee',
        canActivate: [roles('admin')],
        loadComponent: () => import('./features/person-form').then((m) => m.PersonForm),
      },
      {
        path: 'leave',
        title: 'Leave',
        loadComponent: () => import('./features/leave').then((m) => m.Leave),
      },
      {
        path: 'calendar',
        title: 'Calendar',
        loadComponent: () => import('./features/calendar').then((m) => m.Calendar),
      },
      {
        path: 'documents',
        title: 'Documents',
        loadComponent: () => import('./features/documents').then((m) => m.Documents),
      },
      {
        path: 'activity',
        title: 'Activity',
        canActivate: [roles('admin')],
        loadComponent: () => import('./features/activity').then((m) => m.Activity),
      },
      {
        path: 'account',
        title: 'Your account',
        loadComponent: () => import('./features/account').then((m) => m.Account),
      },
      {
        path: '**',
        title: 'Page not found',
        loadComponent: () => import('./features/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
