import { Pages } from '../../core/pages';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Goal } from '../../core/model';
import { Store, number } from '../../core/store';
import { Dialog } from '../../shared/dialog/dialog';

const blank = () => ({
  title: '', priority: 1 as number | null, date: '', metric: '', unit: '', direction: 'Increase',
  baseline: null as number | null, target: null as number | null, version: null as number | null,
});

@Component({
  selector: 'app-goals',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './goals.html',
  styleUrl: './goals.scss',
})
export class Goals {
  readonly pages = new Pages();
  readonly store = inject(Store);
  readonly number = number;
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  readonly form = new FormState();
  readonly dialog = signal<'goal' | 'check' | 'archive' | null>(null);
  goal = blank();
  check = { value: null as number | null, measured: '', note: '' };

  readonly data = computed(() => this.store.data()!);
  readonly selected = computed(() => this.data().goals.find((g) => g.id === this.params()?.get('id')));
  readonly milestones = computed(() => this.data().milestones.filter((m) => m.goalId === this.selected()?.id));
  readonly alignment = computed(() => this.data().measures.alignment);

  constructor() {
    effect(() => {
      if (this.query()?.get('new')) this.create();
    });
  }

  /** The words for progress, which comes only from check-ins. */
  progress(goal: Goal) {
    return goal.progress === null ? 'Unknown' : `${number(goal.progress)}%`;
  }

  latest(goal: Goal) {
    return goal.latest
      ? `Baseline ${goal.baseline}, target ${goal.target}, latest ${goal.latest.value} on ${this.store.when(goal.latest.time)}`
      : `Baseline ${goal.baseline}, target ${goal.target}. No check-in yet`;
  }

  items(goal: Goal) {
    return this.data().items.filter((i) => i.goalId === goal.id && !i.closedAt).length;
  }

  points(goal: Goal) {
    const alignment = this.alignment();
    if (!alignment.total) return 'no accepted work this week';
    const share = alignment.goals.find((g) => g.goalId === goal.id)?.points ?? 0;
    return `${share} of ${alignment.total} points this week`;
  }

  create() {
    this.form.reset();
    this.goal = blank();
    this.dialog.set('goal');
  }

  edit(goal: Goal) {
    this.form.reset();
    this.goal = { ...goal };
    this.dialog.set('goal');
  }

  close() {
    this.dialog.set(null);
    if (this.query()?.get('new')) void this.router.navigate([], { queryParams: {} });
  }

  async save() {
    const id = this.selected()?.id;
    const editing = this.goal.version !== null && id;
    const body = {
      title: this.goal.title, priority: this.goal.priority ?? 0, date: this.goal.date, metric: this.goal.metric,
      unit: this.goal.unit, direction: this.goal.direction, baseline: this.goal.baseline ?? 0,
      target: this.goal.target ?? 0, version: this.goal.version,
    };
    const done = await this.form.run(() =>
      this.store.send(editing ? 'PUT' : 'POST', editing ? `/goals/${id}` : '/goals', body, 'Goal saved'),
    );
    if (done) this.close();
  }

  /** Saves over the newer version, which the owner has now seen. */
  overwrite() {
    this.goal.version = this.form.current()!['version'] as number;
    void this.save();
  }

  keepNewer() {
    void this.store.refresh();
    this.close();
  }

  openCheck() {
    this.form.reset();
    this.check = { value: null, measured: this.data().now.slice(0, 10), note: '' };
    this.dialog.set('check');
  }

  async record(goal: Goal) {
    const body = { value: this.check.value ?? 0, measured: this.check.measured || null, note: this.check.note || null };
    if (await this.form.run(() => this.store.send('POST', `/goals/${goal.id}/check-ins`, body, 'Check-in saved')))
      this.close();
  }

  async status(goal: Goal, status: string) {
    const done = await this.form.run(() =>
      this.store.send('PUT', `/goals/${goal.id}/status`, { status, version: goal.version }, `Goal ${status.toLowerCase()}`),
    );
    if (done) this.close();
  }
}
