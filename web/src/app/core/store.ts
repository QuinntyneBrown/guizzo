import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiError, request } from './api';
import { Item, Workspace } from './model';

/** The one copy of the workspace that every screen reads. */
@Injectable({ providedIn: 'root' })
export class Store {
  private router = inject(Router);
  private loading?: Promise<void>;
  private signature = '';

  readonly data = signal<Workspace | null>(null);
  readonly offline = signal('');
  /** True when the last load got no answer at all. */
  readonly unreachable = signal(false);
  readonly notice = signal('');
  readonly busy = signal(false);
  /** True once a request has been pending for 300 ms. */
  readonly slow = signal(false);
  readonly zone = computed(() => this.data()?.zone || Intl.DateTimeFormat().resolvedOptions().timeZone);

  constructor() {
    void this.refresh();
    setInterval(() => void this.refresh(), 1000);
  }

  refresh(): Promise<void> {
    return (this.loading ??= this.load().finally(() => (this.loading = undefined)));
  }

  private async load() {
    try {
      const next = await request<Workspace>('GET', '/workspace');
      this.announce(next);
      this.data.set(next);
      this.offline.set('');
      this.unreachable.set(false);
    } catch (error) {
      const failure = error as ApiError;
      if (failure.status === 401) void this.router.navigateByUrl('/sign-in');
      else {
        this.unreachable.set(failure.status === 0);
        this.offline.set(failure.message);
      }
    }
  }

  /** Says what changed in the plan, without moving focus. */
  private announce(next: Workspace) {
    const signature = JSON.stringify(next.plan.placements.map((p) => [p.itemId, p.scheduled, p.reason]));
    if (this.signature && signature !== this.signature)
      this.notice.set(`Plan updated. Next: ${next.plan.next.title}`);
    this.signature = signature;
  }

  /** Sends one change, then reloads. Only one change is in flight at a time. */
  async send<T>(method: string, path: string, body?: unknown, saved = 'Saved'): Promise<T> {
    if (this.busy()) throw new ApiError(429, 'Wait for the current change to finish.');
    this.busy.set(true);
    const timer = setTimeout(() => this.slow.set(true), 300);
    try {
      const result = await request<T>(method, path, body);
      this.loading = undefined;
      await this.refresh();
      this.notice.set(saved);
      return result;
    } finally {
      clearTimeout(timer);
      this.slow.set(false);
      this.busy.set(false);
    }
  }

  item(id: string | null | undefined): Item | undefined {
    return this.data()?.items.find((i) => i.id === id);
  }

  goalTitle(id: string | null | undefined) {
    return this.data()?.goals.find((g) => g.id === id)?.title ?? 'No goal';
  }

  providerName(id: string | null | undefined) {
    return this.data()?.providers.find((p) => p.id === id)?.name ?? id ?? 'unknown';
  }

  accountName(id: string | null | undefined) {
    const account = this.data()?.accounts.find((a) => a.id === id);
    return account ? `${this.providerName(account.provider)}, ${account.label}` : 'unknown';
  }

  /** An instant in the owner's zone, such as "Sun 27 Dec, 14:10". */
  when(instant: string | null | undefined, zone = this.zone()) {
    if (!instant) return 'unknown';
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: zone,
    }).format(new Date(instant));
  }

  day(date: string | null | undefined) {
    if (!date) return 'no date';
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(date + 'T00:00:00Z'));
  }

  /** How long ago or until, in plain words. */
  span(hours: number) {
    const minutes = Math.round(Math.abs(hours) * 60);
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    return `${Math.floor(minutes / 1440)} days`;
  }

  until(instant: string | null | undefined) {
    const now = this.data()?.now;
    return instant && now ? this.span((Date.parse(instant) - Date.parse(now)) / 3_600_000) : 'unknown';
  }
}

export const number = (value: number | null | undefined, missing = 'unknown') =>
  value === null || value === undefined ? missing : String(Math.round(value * 100) / 100);
