import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Next · Guizzo', loadComponent: () => import('./screens/next-action/next-action').then((m) => m.NextAction) },
  { path: 'send/:id', title: 'Review before sending · Guizzo', loadComponent: () => import('./screens/send-preview/send-preview').then((m) => m.SendPreview) },
  { path: 'jobs', title: 'Jobs · Guizzo', loadComponent: () => import('./screens/jobs/jobs').then((m) => m.Jobs) },
  { path: 'goals', title: 'Goals · Guizzo', loadComponent: () => import('./screens/goals/goals').then((m) => m.Goals) },
  { path: 'goals/:id', title: 'Goal · Guizzo', loadComponent: () => import('./screens/goals/goals').then((m) => m.Goals) },
  { path: 'plan', title: 'Plan · Guizzo', loadComponent: () => import('./screens/plan/plan').then((m) => m.Plan) },
  { path: 'work/:id', title: 'Work item · Guizzo', loadComponent: () => import('./screens/work-item/work-item').then((m) => m.WorkItem) },
  { path: 'inbox', title: 'Inbox · Guizzo', loadComponent: () => import('./screens/inbox/inbox').then((m) => m.Inbox) },
  { path: 'capacity', title: 'Capacity · Guizzo', loadComponent: () => import('./screens/capacity/capacity').then((m) => m.Capacity) },
  { path: 'what-if', title: 'What if · Guizzo', loadComponent: () => import('./screens/what-if/what-if').then((m) => m.WhatIf) },
  { path: 'queue', title: 'Queue · Guizzo', loadComponent: () => import('./screens/queue/queue').then((m) => m.Queue) },
  { path: 'assist', title: 'Assist · Guizzo', loadComponent: () => import('./screens/assist/assist').then((m) => m.Assist) },
  { path: 'review', title: 'Review · Guizzo', loadComponent: () => import('./screens/weekly-review/weekly-review').then((m) => m.WeeklyReview) },
  { path: 'settings', title: 'Settings · Guizzo', loadComponent: () => import('./screens/settings/settings').then((m) => m.Settings) },
  { path: 'welcome', title: 'Welcome · Guizzo', loadComponent: () => import('./screens/welcome/welcome').then((m) => m.Welcome) },
  { path: 'sign-in', title: 'Sign in · Guizzo', loadComponent: () => import('./screens/sign-in/sign-in').then((m) => m.SignIn) },
  { path: '**', redirectTo: '' },
];
