import { signal } from '@angular/core';

const SIZE = 100;

/** Long lists are shown a hundred at a time. Each list on a screen has its own name. */
export class Pages {
  private readonly shown = signal<Record<string, number>>({});

  of<T>(name: string, list: T[]): T[] {
    return list.slice(0, this.limit(name));
  }

  more(name: string, list: unknown[]) {
    return list.length > this.limit(name);
  }

  next(name: string) {
    this.shown.update((shown) => ({ ...shown, [name]: this.limit(name) + SIZE }));
  }

  private limit(name: string) {
    return this.shown()[name] ?? SIZE;
  }
}
