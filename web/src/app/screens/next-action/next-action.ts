import { Pages } from '../../core/pages';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Store } from '../../core/store';
import { Dialog } from '../../shared/dialog/dialog';
import { Tide } from '../../shared/tide/tide';

@Component({
  selector: 'app-next-action',
  imports: [Dialog, FormsModule, RouterLink, Tide],
  templateUrl: './next-action.html',
  styleUrl: './next-action.scss',
})
export class NextAction {
  readonly pages = new Pages();
  readonly store = inject(Store);
  readonly form = new FormState();
  readonly dialog = signal<'pin' | 'defer' | 'decline' | 'remove-sample' | null>(null);
  until = '';

  readonly data = computed(() => this.store.data()!);
  readonly next = computed(() => this.data().plan.next);
  readonly item = computed(() => this.store.item(this.next().itemId));
  readonly placement = computed(() => this.data().plan.placements.find((p) => p.itemId === this.next().itemId));
  readonly blocked = computed(() => this.data().plan.placements.filter((p) => p.constraint !== null));
  readonly aside = computed(() => this.data().plan.placements.filter((p) => !p.open && !p.scheduled && p.constraint === null));
  readonly overdue = computed(() => this.data().plan.slipping);
  readonly failures = computed(() => Object.entries(this.data().plan.noFit?.failures ?? {}));

  readonly milestone = computed(
    () => this.data().milestones.find((m) => m.id === this.item()?.milestoneId)?.title ?? 'unknown',
  );
  readonly goal = computed(() => {
    const goal = this.data().goals.find((g) => g.id === this.item()?.goalId);
    return goal ? `${goal.title} (priority ${goal.priority})` : 'No goal';
  });
  readonly usage = computed(() => {
    const fit = this.placement()?.fits[0];
    return fit ? `${fit.amount} ${fit.unit} (${fit.estimated ? 'estimated' : 'your estimate'})` : 'unknown';
  });

  readonly status = computed(() => {
    const kind = this.next().kind;
    if (kind === 'item') return this.placement()?.wait ? 'Waiting for the open job' : 'Ready to send';
    if (kind === 'approve') return 'Needs your approval';
    if (kind === 'evidence') return 'Awaiting your review';
    return 'Next step';
  });

  open(name: 'pin' | 'defer' | 'decline' | 'remove-sample') {
    this.form.reset();
    this.dialog.set(name);
  }

  async prefer(id: string, mode: 'pin' | 'defer' | 'decline' | 'restore', until: string | null = null) {
    const done = await this.form.run(() => this.store.send('PUT', `/work/${id}/preference`, { mode, until }, 'Plan updated'));
    if (done) this.dialog.set(null);
  }

  defer() {
    const until = this.until ? new Date(this.until).toISOString() : null;
    void this.prefer(this.next().itemId!, 'defer', until);
  }

  async checkTutti() {
    await this.form.run(() => this.store.send('POST', '/connection/test', {}, 'Checked'));
  }

  async removeSample() {
    if (await this.form.run(() => this.store.send('DELETE', '/sample', undefined, 'Sample data removed')))
      this.dialog.set(null);
  }
}
