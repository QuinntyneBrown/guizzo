import { Component, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Assistant, Draft, Task } from '../../core/assistant';
import { FormState } from '../../core/form';
import { Store } from '../../core/store';

interface Context { id: string; label: string; text: string; chosen: boolean }

@Component({
  selector: 'app-assist',
  imports: [FormsModule, RouterLink],
  templateUrl: './assist.html',
  styleUrl: './assist.scss',
})
export class Assist implements OnDestroy {
  readonly store = inject(Store);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  readonly model = new Assistant();
  readonly form = new FormState();
  readonly draft = signal<Draft | null>(null);
  readonly applied = signal('');
  readonly undone = signal(false);
  task: Task = 'milestones';
  goalId = '';
  itemId = '';
  context: Context[] = [];

  readonly data = computed(() => this.store.data()!);
  readonly open = computed(() => this.data().items.filter((i) => !i.closedAt));

  constructor() {
    void this.model.check();
    const ready = effect(() => {
      if (!this.store.data()) return;
      untracked(() => {
        const item = this.query()?.get('item');
        this.goalId = this.data().goals[0]?.id ?? '';
        this.itemId = item || this.open()[0]?.id || '';
        if (item) this.task = 'prompt';
        this.choose();
      });
      ready.destroy();
    });
  }

  ngOnDestroy() {
    this.model.cancel();
  }

  /** What the model will see for this task. Only the chosen parts are passed to it. */
  choose() {
    this.draft.set(null);
    this.applied.set('');
    // Why the model can't be used stays on screen; only a failed draft's reason is cleared.
    if (this.model.state() !== 'unavailable') this.model.problem.set('');
    const context: Context[] = [];
    const add = (id: string, label: string, text: string, chosen = true) => context.push({ id, label, text, chosen });
    const goal = this.data().goals.find((g) => g.id === this.goalId);
    const item = this.store.item(this.itemId);
    if (this.task === 'split' || this.task === 'prompt') {
      if (item) {
        add('item', `Work item: ${item.title}`, `Work item: ${item.title}\nPrompt: ${item.prompt}`);
        if (item.checks.length)
          add('checks', 'Its acceptance checks', `Acceptance checks: ${item.checks.map((c) => c.text).join('; ')}`);
      }
    } else if (goal) {
      add('goal', `Goal: ${goal.title}, metric and target date`,
        `Goal: ${goal.title}. Metric: ${goal.metric} from ${goal.baseline} to ${goal.target} ${goal.unit} by ${goal.date}.`);
      const milestones = this.data().milestones.filter((m) => m.goalId === goal.id).map((m) => m.title);
      if (milestones.length) add('milestones', `Milestones: ${milestones.join(', ')}`, `Milestones: ${milestones.join('; ')}`);
      const work = this.open().filter((i) => i.goalId === goal.id);
      if (work.length)
        add('work', 'Work item prompts', `Planned work: ${work.map((i) => `${i.title}: ${i.prompt}`).join('; ')}`, this.task === 'critique');
    }
    this.context = context;
  }

  chosen() {
    return this.context.some((c) => c.chosen);
  }

  async run() {
    this.draft.set(null);
    this.applied.set('');
    this.undone.set(false);
    this.form.reset();
    const text = this.context.filter((c) => c.chosen).map((c) => c.text).join('\n');
    this.draft.set(await this.model.draft(this.task, text));
  }

  private proposal() {
    const draft = this.draft()!;
    const item = this.store.item(this.itemId);
    switch (draft.task) {
      case 'milestones':
        return { milestones: draft.titles.map((title) => ({ title, goalId: this.goalId })) };
      case 'split':
        return { work: draft.work.map((w) => ({ ...w, goalId: item?.goalId ?? null, milestoneId: item?.milestoneId ?? null })) };
      case 'prompt':
        return { edits: [{ itemId: this.itemId, prompt: draft.prompt }] };
      default:
        return {};
    }
  }

  async apply() {
    await this.form.run(async () => {
      const result = await this.store.send<{ id: string }>('POST', '/proposals/apply', this.proposal(), 'Applied');
      this.applied.set(result.id);
      this.draft.set(null);
    });
  }

  async undo() {
    await this.form.run(async () => {
      await this.store.send('POST', `/proposals/${this.applied()}/undo`, {}, 'Undone');
      this.applied.set('');
      this.undone.set(true);
    });
  }

  reject() {
    this.draft.set(null);
  }
}
