import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Container, Item } from '../../core/model';
import { Store } from '../../core/store';
import { describe, inInbox } from '../../core/work';
import { Dialog } from '../../shared/dialog/dialog';

type Grouping = 'horizon' | 'date' | 'goal';
type DialogName = 'filters' | 'new' | 'milestones' | 'milestone' | 'feature' | 'remove';

const noFilters = () => ({ goal: '', provider: '', readiness: '', approval: '' });
const blankContainer = () => ({
  id: '', title: '', goalId: '', milestoneId: '', project: '', repository: '', ref: '', version: null as number | null,
});

@Component({
  selector: 'app-plan',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './plan.html',
  styleUrl: './plan.scss',
})
export class Plan {
  readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  readonly form = new FormState();
  readonly dialog = signal<DialogName | null>(null);
  readonly grouping = signal<Grouping>('horizon');
  readonly view = signal<'board' | 'list'>(window.matchMedia('(max-width: 719px)').matches ? 'list' : 'board');
  readonly filters = signal(noFilters());
  readonly shown = signal(100);
  readonly moved = signal('');
  draft = noFilters();
  work = { title: '', goalId: '', featureId: '' };
  container = blankContainer();
  removing: Container | null = null;

  readonly data = computed(() => this.store.data()!);
  readonly inbox = computed(() => this.data().items.filter(inInbox).length);

  readonly items = computed(() => {
    const filters = this.filters();
    return this.data().items.filter(
      (item) =>
        !item.closedAt &&
        (!filters.goal || item.goalId === filters.goal) &&
        (!filters.provider || item.providers.includes(filters.provider)) &&
        (!filters.readiness || item.ready === (filters.readiness === 'Ready')) &&
        (!filters.approval || item.approved === (filters.approval === 'Approved')),
    );
  });

  readonly active = computed(() => {
    const filters = this.filters();
    return [
      filters.goal && `Goal: ${this.store.goalTitle(filters.goal)}`,
      filters.provider && `Provider: ${filters.provider}`,
      filters.readiness && `Readiness: ${filters.readiness}`,
      filters.approval && `Approval: ${filters.approval}`,
    ].filter(Boolean) as string[];
  });

  readonly groups = computed(() => {
    const items = this.items().slice(0, this.shown());
    const group = (name: string, keep: (item: Item) => boolean) => ({ name, items: items.filter(keep) });
    if (this.grouping() === 'horizon')
      return ['Now', 'Next', 'Later'].map((name) => group(name, (i) => i.horizon === name));
    if (this.grouping() === 'goal')
      return [
        ...this.data().goals.map((goal) => group(goal.title, (i) => i.goalId === goal.id)),
        group('No goal', (i) => !i.goalId),
      ].filter((g) => g.items.length);
    const dates = [...new Set(items.map((i) => i.due).filter((d): d is string => !!d))].sort();
    return [
      ...dates.map((date) => group(this.store.day(date), (i) => i.due === date)),
      group('Undated', (i) => !i.due),
    ].filter((g) => g.items.length);
  });

  constructor() {
    effect(() => {
      if (this.query()?.get('milestones')) this.dialog.set('milestones');
      const view = this.query()?.get('view');
      if (view === 'goal') this.grouping.set('goal');
    });
  }

  describe(item: Item) {
    return describe(this.data(), item);
  }

  async move(item: Item, direction: 'up' | 'down', group: Item[]) {
    const index = group.indexOf(item);
    const other = group[index + (direction === 'up' ? -1 : 1)];
    if (!other) return;
    const body = direction === 'up' ? { before: other.id } : { before: item.id };
    const target = direction === 'up' ? item.id : other.id;
    if (await this.form.run(() => this.store.send('POST', `/work/${target}/move`, body, 'Order saved')))
      this.moved.set(`${item.title} moved ${direction}.`);
  }

  openFilters() {
    this.draft = { ...this.filters() };
    this.dialog.set('filters');
  }

  applyFilters() {
    this.filters.set({ ...this.draft });
    this.dialog.set(null);
  }

  clearFilters() {
    this.filters.set(noFilters());
  }

  openNew() {
    this.form.reset();
    this.work = { title: '', goalId: this.data().goals[0]?.id ?? '', featureId: '' };
    this.dialog.set('new');
  }

  featuresOf(goalId: string) {
    const milestones = this.data().milestones.filter((m) => m.goalId === goalId).map((m) => m.id);
    return this.data().features.filter((f) => milestones.includes(f.milestoneId));
  }

  async addDraft() {
    let id = '';
    const done = await this.form.run(async () => {
      const body = {
        title: this.work.title, goalId: this.work.goalId || null, featureId: this.work.featureId || null,
        ready: false, publish: false,
      };
      id = (await this.store.send<{ id: string }>('POST', '/work', body, 'Draft added')).id;
    });
    if (done) await this.router.navigate(['/work', id]);
  }

  goalName(milestone: Container) {
    return this.store.goalTitle(milestone.goalId);
  }

  featureNames(milestone: Container) {
    const names = this.data().features.filter((f) => f.milestoneId === milestone.id).map((f) => f.title);
    return names.length ? `Features: ${names.join(', ')}` : 'No features yet';
  }

  itemCount(milestone: Container) {
    return this.data().items.filter((i) => i.milestoneId === milestone.id && !i.closedAt).length;
  }

  editMilestone(milestone?: Container) {
    this.form.reset();
    this.container = milestone
      ? { ...milestone, milestoneId: '' }
      : { ...blankContainer(), goalId: this.query()?.get('milestones') || this.data().goals[0]?.id || '' };
    this.dialog.set('milestone');
  }

  addFeature() {
    this.form.reset();
    this.container = { ...blankContainer(), milestoneId: this.data().milestones[0]?.id ?? '' };
    this.dialog.set('feature');
  }

  async saveContainer(kind: 'milestones' | 'features') {
    const { id, ...body } = this.container;
    const done = await this.form.run(() =>
      this.store.send(id ? 'PUT' : 'POST', id ? `/${kind}/${id}` : `/${kind}`, body, 'Saved'),
    );
    if (done) this.dialog.set('milestones');
  }

  askRemove(milestone: Container) {
    this.form.reset();
    this.removing = milestone;
    this.dialog.set('remove');
  }

  async remove() {
    const id = this.removing!.id;
    const done = await this.form.run(() =>
      this.store.send('DELETE', `/milestones/${id}?confirmed=true`, undefined, 'Milestone removed'),
    );
    if (done) this.dialog.set('milestones');
  }
}
