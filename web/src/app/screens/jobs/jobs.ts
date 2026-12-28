import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { request } from '../../core/api';
import { FormState } from '../../core/form';
import { Dispatch } from '../../core/model';
import { Store, number } from '../../core/store';
import { Dialog } from '../../shared/dialog/dialog';

interface Entry { at: string; actor: string; event: string; outcome: string }

const WAITING: Record<string, { reason: string; remedy: string }> = {
  'agent-limit': { reason: 'The agent reached its usage limit', remedy: 'Wait, or update the capacity you know.' },
  'agent-signed-out': { reason: 'The agent is signed out', remedy: 'Sign in to the agent on the Tutti computer.' },
  'missing-capabilities': { reason: 'No computer has the agent it needs', remedy: 'Install or enable the agent in Tutti.' },
  'node-busy': { reason: 'The computer is busy', remedy: 'It starts when the current work ends.' },
  'no-node-online': { reason: 'No computer is online', remedy: 'Turn on a computer that runs Tutti.' },
};

@Component({
  selector: 'app-jobs',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './jobs.html',
  styleUrl: './jobs.scss',
})
export class Jobs {
  readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  readonly form = new FormState();
  readonly dialog = signal<'stop' | 'cancel' | 'retry' | 'resolve' | 'history' | null>(null);
  readonly history = signal<Entry[]>([]);
  readonly shown = signal(100);
  outcome = 'did-not-run';
  amount: number | null = null;

  readonly data = computed(() => this.store.data()!);
  readonly selected = computed(() => this.data().dispatches.find((d) => d.id === this.query()?.get('id')));

  title(dispatch: Dispatch) {
    return this.store.item(dispatch.itemId)?.title ?? dispatch.itemId;
  }

  state(dispatch: Dispatch) {
    return dispatch.waiting ? `Waiting: ${WAITING[dispatch.waiting]?.reason.toLowerCase() ?? dispatch.waiting}` : dispatch.label;
  }

  waiting(dispatch: Dispatch) {
    if (!dispatch.waiting) return null;
    return WAITING[dispatch.waiting] ?? { reason: dispatch.waiting, remedy: 'Check the job in Tutti.' };
  }

  open(dispatch: Dispatch) {
    return ['pending', 'queued', 'running', 'blocked', 'ambiguous', 'unknown', 'defect'].includes(dispatch.status);
  }

  /** Another connected provider that could run a job stuck at its limit, but isn't approved for the item. */
  substitute(dispatch: Dispatch) {
    const data = this.data();
    const item = this.store.item(dispatch.itemId);
    if (dispatch.waiting !== 'agent-limit' || !item) return null;
    return data.accounts.find((a) => a.confirmed && data.settings.providers.includes(a.provider) &&
      !item.providers.includes(a.provider) && !data.blocks.some((b) => b.provider === a.provider))?.provider ?? null;
  }

  used(dispatch: Dispatch) {
    const data = this.data();
    const held = data.reservations.filter((r) => r.dispatchId === dispatch.id);
    if (held.length) return held.map((r) => `${number(r.amount)} ${r.unit} held`).join(', ');
    const spent = data.usage.filter((u) => u.dispatchId === dispatch.id && !u.superseded);
    if (!spent.length) return 'Nothing';
    return spent
      .map((u) => `${number(u.amount)} ${u.unit} used${u.confirmed ? '' : ', unconfirmed'}`)
      .join('; ');
  }

  cost(dispatch: Dispatch) {
    return dispatch.costUsd === null ? 'not reported' : `US$${number(dispatch.costUsd)}, the CLI’s estimate, not a charge`;
  }

  tokens(dispatch: Dispatch) {
    return dispatch.inputTokens === null && dispatch.outputTokens === null
      ? 'not reported'
      : `${dispatch.inputTokens ?? 0} in, ${dispatch.outputTokens ?? 0} out`;
  }

  ask(name: 'stop' | 'cancel' | 'retry' | 'resolve') {
    this.form.reset();
    this.dialog.set(name);
  }

  async openHistory(dispatch: Dispatch) {
    this.history.set([]);
    this.dialog.set('history');
    await this.form.run(async () => this.history.set(await request<Entry[]>('GET', `/dispatch/${dispatch.id}/history`)));
  }

  private async act(path: string, body: unknown, saved: string) {
    const done = await this.form.run(() => this.store.send('POST', path, body, saved));
    if (done) this.dialog.set(null);
    return done;
  }

  stop(stopped: boolean) {
    void this.act('/dispatch/stop', { stopped }, stopped ? 'Dispatch stopped. Running jobs continue.' : 'Dispatch resumed');
  }

  cancel(dispatch: Dispatch) {
    void this.act(`/dispatch/${dispatch.id}/cancel`, {}, 'Cancel requested');
  }

  refresh(dispatch: Dispatch) {
    void this.act(`/dispatch/${dispatch.id}/refresh`, {}, 'Job read');
  }

  acknowledge(dispatch: Dispatch) {
    void this.act(`/dispatch/${dispatch.id}/substitution`, {}, 'Noted');
  }

  async retry(dispatch: Dispatch) {
    let next = '';
    const done = await this.form.run(async () => {
      next = (await this.store.send<{ id: string }>('POST', `/dispatch/${dispatch.id}/retry-preview`, {}, 'Retry prepared')).id;
    });
    if (done) await this.router.navigate(['/send', dispatch.itemId], { queryParams: { preview: next } });
  }

  resolve(dispatch: Dispatch) {
    if (this.outcome === 'hold') {
      this.dialog.set(null);
      return;
    }
    void this.act(
      `/dispatch/${dispatch.id}/resolve`,
      { outcome: this.outcome, amount: this.outcome === 'ran' ? this.amount : null },
      'Decision recorded',
    );
  }
}
