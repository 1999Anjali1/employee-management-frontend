import { Routes } from '@angular/router';
import { guestOnly, roles, signedIn } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestOnly],
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: 'forgot-password',
    title: 'Reset your password',
    loadComponent: () => import('./pages/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    title: 'Choose a password',
    loadComponent: () => import('./pages/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('./pages/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Home',
        loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'people',
        title: 'People',
        loadComponent: () => import('./pages/people').then((m) => m.People),
      },
      {
        path: 'people/new',
        title: 'Add employee',
        canActivate: [roles('admin')],
        loadComponent: () => import('./pages/person-form').then((m) => m.PersonForm),
      },
      {
        path: 'people/:id',
        title: 'Employee',
        loadComponent: () => import('./pages/person').then((m) => m.Person),
      },
      {
        path: 'people/:id/edit',
        title: 'Edit employee',
        canActivate: [roles('admin')],
        loadComponent: () => import('./pages/person-form').then((m) => m.PersonForm),
      },
      {
        path: 'leave',
        title: 'Leave',
        loadComponent: () => import('./pages/leave').then((m) => m.Leave),
      },
      {
        path: 'calendar',
        title: 'Calendar',
        loadComponent: () => import('./pages/calendar').then((m) => m.Calendar),
      },
      {
        path: 'documents',
        title: 'Documents',
        loadComponent: () => import('./pages/documents').then((m) => m.Documents),
      },
      {
        path: 'activity',
        title: 'Activity',
        canActivate: [roles('admin')],
        loadComponent: () => import('./pages/activity').then((m) => m.Activity),
      },
      {
        path: 'account',
        title: 'Your account',
        loadComponent: () => import('./pages/account').then((m) => m.Account),
      },
      {
        path: '**',
        title: 'Page not found',
        loadComponent: () => import('./pages/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
