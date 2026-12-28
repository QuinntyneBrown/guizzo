import { Pages } from '../../core/pages';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Item } from '../../core/model';
import { Store } from '../../core/store';
import { describe, toInput } from '../../core/work';
import { Dialog } from '../../shared/dialog/dialog';

interface EstimateDraft { provider: string; amount: number | null; unit: string }

@Component({
  selector: 'app-work-item',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './work-item.html',
  styleUrl: './work-item.scss',
})
export class WorkItem {
  readonly pages = new Pages();
  readonly store = inject(Store);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  readonly form = new FormState();
  readonly dialog = signal<'edit' | 'approve' | null>(null);
  readonly units = ['requests', 'credits', 'tokens', 'percent', 'minutes', 'cost'];
  readonly verdicts = signal<Record<number, boolean>>({});
  draft = {} as ReturnType<typeof toInput>;
  checksText = '';
  estimates: EstimateDraft[] = [];

  readonly data = computed(() => this.store.data()!);
  readonly item = computed(() => this.store.item(this.params()?.get('id')));
  readonly goal = computed(() => this.data().goals.find((g) => g.id === this.item()?.goalId));
  readonly milestone = computed(() => this.data().milestones.find((m) => m.id === this.item()?.milestoneId));
  readonly feature = computed(() => this.data().features.find((f) => f.id === this.item()?.featureId));
  readonly history = computed(() =>
    this.data().history.filter((h) => h.itemId === this.item()?.id).sort((a, b) => a.id - b.id),
  );
  readonly dispatch = computed(() => this.data().dispatches.find((d) => d.itemId === this.item()?.id));
  readonly placement = computed(() => this.data().plan.placements.find((p) => p.itemId === this.item()?.id));
  readonly dependencies = computed(() =>
    (this.item()?.dependencies ?? []).map((id) => this.store.item(id)).filter((i): i is Item => !!i),
  );

  state(item: Item) {
    if (item.closedAt) return 'Closed';
    const state = describe(this.data(), item).state;
    if (state === 'Approved') return 'Ready and approved';
    return state;
  }

  estimate(item: Item) {
    return item.estimates.length
      ? item.estimates.map((e) => `${e.amount} ${e.unit} (${e.provider})`).join(', ')
      : 'unknown';
  }

  others(item: Item) {
    return this.data().items.filter((i) => i.id !== item.id && !i.closedAt);
  }

  edit(item: Item) {
    this.form.reset();
    this.draft = toInput(item);
    this.checksText = item.checks.map((c) => c.text).join('\n');
    this.estimates = this.data().providers.map((p) => {
      const found = item.estimates.find((e) => e.provider === p.id);
      return { provider: p.id, amount: found?.amount ?? null, unit: found?.unit ?? 'requests' };
    });
    this.dialog.set('edit');
  }

  toggle(list: string[], value: string, on: boolean) {
    const index = list.indexOf(value);
    if (on && index < 0) list.push(value);
    if (!on && index >= 0) list.splice(index, 1);
  }

  async save(item: Item) {
    const body = {
      ...this.draft,
      goalId: this.draft.goalId || null,
      featureId: this.draft.featureId || null,
      milestoneId: this.draft.featureId ? null : this.draft.milestoneId || null,
      effort: this.draft.effort ? Number(this.draft.effort) : null,
      checks: this.checksText.split('\n').map((c) => c.trim()).filter(Boolean),
      estimates: this.estimates.filter((e) => e.amount !== null),
    };
    if (await this.form.run(() => this.store.send('PUT', `/work/${item.id}`, body, 'Changes saved')))
      this.dialog.set(null);
  }

  /** Saves over the newer version, which the owner has now seen. */
  overwrite(item: Item) {
    this.draft.version = this.form.current()!['version'] as number;
    void this.save(item);
  }

  keepNewer() {
    void this.store.refresh();
    this.dialog.set(null);
  }

  openApprove() {
    this.form.reset();
    this.dialog.set('approve');
  }

  async approve(item: Item) {
    const body = { version: item.version };
    if (await this.form.run(() => this.store.send('POST', `/work/${item.id}/approval`, body, 'Approved')))
      this.dialog.set(null);
  }

  revoke(item: Item) {
    void this.form.run(() => this.store.send('DELETE', `/work/${item.id}/approval`, undefined, 'Approval removed'));
  }

  accepted(item: Item, index: number) {
    return this.verdicts()[index] ?? item.checks[index].verdict === 'accepted';
  }

  async verdict(item: Item, index: number, accepted: boolean) {
    this.verdicts.update((v) => ({ ...v, [index]: accepted }));
  }

  async close(item: Item) {
    const dispatch = this.dispatch()!;
    const verdicts = item.checks.map((_, i) => (this.accepted(item, i) ? 'accepted' : ''));
    await this.form.run(async () => {
      await this.store.send('POST', `/dispatch/${dispatch.id}/evidence`, { verdicts }, 'Verdicts saved');
      await this.store.send('POST', `/work/${item.id}/close`, {}, 'Work closed');
    });
  }

  reject() {
    void this.form.run(() =>
      this.store.send('POST', `/dispatch/${this.dispatch()!.id}/return`, {}, 'Returned to the backlog'),
    );
  }
}
