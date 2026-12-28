import { Pages } from '../../core/pages';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { request } from '../../core/api';
import { FormState } from '../../core/form';
import { Efficiency } from '../../core/model';
import { Store, number } from '../../core/store';
import { Dialog } from '../../shared/dialog/dialog';

interface Review {
  week: string; from: string; to: string; closed: boolean; revised: boolean;
  alignment: { aligned: number; total: number; percent: number | null; goals: { goalId: string; title: string; points: number; change: string }[] };
  drift: { unalignedPercent: number | null; unalignedAccepted: string[]; idleGoals: string[]; overdueGoals: string[]; unalignedWork: string[]; none: boolean };
  completed: { itemId: string; title: string; points: number | null; aligned: boolean | null }[];
  failed: { id: string; title: string; status: string }[];
  utilization: Efficiency[];
  accuracy: { title: string; unit: string; estimated: number; reported: number | null; difference: number | null }[];
  commitments: { itemId: string; title: string | null }[];
}

@Component({
  selector: 'app-weekly-review',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './weekly-review.html',
  styleUrl: './weekly-review.scss',
})
export class WeeklyReview {
  readonly pages = new Pages();
  readonly store = inject(Store);
  readonly number = number;
  readonly form = new FormState();
  readonly review = signal<Review | null>(null);
  readonly failure = signal('');
  readonly dialog = signal<'commit' | 'measures' | null>(null);
  readonly committed = signal(0);
  chosen: string[] = [];
  date = '';

  readonly data = computed(() => this.store.data()!);
  readonly open = computed(() => this.data().items.filter((i) => !i.closedAt));
  private readonly revision = computed(() => this.store.data()?.revision);

  constructor() {
    // Loaded again whenever the stored data changes.
    effect(() => {
      this.revision();
      untracked(() => void this.load());
    });
  }

  async load() {
    try {
      const query = this.date ? `?week=${this.date}` : '';
      this.review.set(await request<Review>('GET', `/review${query}`));
      this.failure.set('');
    } catch (error) {
      this.failure.set((error as Error).message);
    }
  }

  step(days: number) {
    const date = new Date(this.review()!.week + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    this.date = date.toISOString().slice(0, 10);
    this.committed.set(0);
    void this.load();
  }

  /** The days a review covers, such as "28 December to 3 January". */
  period(review: Review) {
    const first = new Date(review.week + 'T00:00:00Z');
    const last = new Date(first);
    last.setUTCDate(first.getUTCDate() + 6);
    const format = (date: Date, month: boolean) =>
      new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: month ? 'long' : undefined, timeZone: 'UTC' }).format(date);
    return `${format(first, first.getUTCMonth() !== last.getUTCMonth())} to ${format(last, true)}`;
  }

  empty(review: Review) {
    return !this.data().goals.length && !review.completed.length && !review.failed.length;
  }

  efficiency(entry: Efficiency, closed: boolean) {
    if (entry.percent === null) return 'unknown, left out of averages';
    const estimated = entry.estimated ? ' (estimated)' : '';
    return `${number(entry.used)} of ${number(entry.usable)} ${entry.unit}, ${entry.percent}%` +
      (closed ? '' : ' so far') + `. ${number(entry.unused)} ${entry.unit} unused${estimated}`;
  }

  openCommit() {
    this.form.reset();
    this.chosen = this.review()!.commitments.map((c) => c.itemId);
    this.dialog.set('commit');
  }

  toggle(id: string, on: boolean) {
    this.chosen = on ? [...this.chosen, id] : this.chosen.filter((c) => c !== id);
  }

  async commit() {
    const body = { week: this.review()!.week, itemIds: this.chosen };
    if (await this.form.run(() => this.store.send('POST', '/review/commitments', body, 'Commitments saved'))) {
      this.committed.set(this.chosen.length);
      this.dialog.set(null);
      await this.load();
    }
  }
}
