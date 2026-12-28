import { signal } from '@angular/core';
import { ApiError } from './api';

/** The state of one form: field errors, the message shown with it and a newer version, if any. */
export class FormState {
  readonly errors = signal<Record<string, string | undefined>>({});
  readonly message = signal('');
  /** True when the server could not be reached, so the same entry can be sent again. */
  readonly offline = signal(false);
  readonly current = signal<Record<string, unknown> | null>(null);

  reset() {
    this.errors.set({});
    this.message.set('');
    this.offline.set(false);
    this.current.set(null);
  }

  /** Runs a change. The entered text stays whatever happens. */
  async run(change: () => Promise<unknown>): Promise<boolean> {
    this.reset();
    try {
      await change();
      return true;
    } catch (error) {
      const failure = error as ApiError;
      this.errors.set(failure.errors);
      this.message.set(failure.message);
      this.offline.set(failure.status === 0);
      this.current.set((failure.current as Record<string, unknown>) ?? null);
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return false;
    }
  }
}
