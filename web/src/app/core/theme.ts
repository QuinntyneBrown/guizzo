import { Injectable, signal } from '@angular/core';

export type Choice = 'system' | 'light' | 'dark';

/** Follows the system theme until the owner chooses one. */
@Injectable({ providedIn: 'root' })
export class Theme {
  readonly choice = signal<Choice>(this.saved());

  constructor() {
    this.apply(this.choice());
  }

  set(choice: Choice) {
    this.choice.set(choice);
    if (choice === 'system') localStorage.removeItem('theme');
    else localStorage.setItem('theme', choice);
    this.apply(choice);
  }

  private saved(): Choice {
    const value = localStorage.getItem('theme');
    return value === 'light' || value === 'dark' ? value : 'system';
  }

  private apply(choice: Choice) {
    if (choice === 'system') delete document.documentElement.dataset['theme'];
    else document.documentElement.dataset['theme'] = choice;
  }
}
