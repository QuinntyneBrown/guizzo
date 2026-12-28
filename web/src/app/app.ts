import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { filter } from 'rxjs';
import { Store } from './core/store';
import { Theme } from './core/theme';

interface Link { path: string; name: string; extra: boolean }

@Component({
  selector: 'app-root',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly store = inject(Store);
  readonly theme = inject(Theme);
  readonly more = signal(false);
  readonly bare = signal(false);
  readonly links: Link[] = [
    { path: '/', name: 'Next', extra: false },
    { path: '/plan', name: 'Plan', extra: false },
    { path: '/capacity', name: 'Capacity', extra: false },
    { path: '/jobs', name: 'Jobs', extra: false },
    { path: '/goals', name: 'Goals', extra: true },
    { path: '/inbox', name: 'Inbox', extra: true },
    { path: '/what-if', name: 'What if', extra: true },
    { path: '/queue', name: 'Queue', extra: true },
    { path: '/assist', name: 'Assist', extra: true },
    { path: '/review', name: 'Review', extra: true },
    { path: '/settings', name: 'Settings', extra: true },
  ];

  constructor() {
    const router = inject(Router);
    router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.more.set(false);
      this.bare.set(event.urlAfterRedirects.startsWith('/sign-in'));
    });
  }

  clock() {
    const now = this.store.data()?.now;
    return now ? this.store.when(now) : '';
  }

  /** Moves focus to the content, for the skip link. */
  skip(event: Event, main: HTMLElement) {
    event.preventDefault();
    main.focus();
  }
}
