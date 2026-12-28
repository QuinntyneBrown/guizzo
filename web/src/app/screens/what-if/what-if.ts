import { Pages } from '../../core/pages';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Store } from '../../core/store';

interface Row { itemId: string; title: string; scheduled: boolean; reason: string }
interface Result { plan: Row[]; slipping: { itemId: string; title: string; due: string; reason: string }[] }

@Component({
  selector: 'app-what-if',
  imports: [FormsModule, RouterLink],
  templateUrl: './what-if.html',
  styleUrl: './what-if.scss',
})
export class WhatIf {
  readonly pages = new Pages();
  readonly store = inject(Store);
  readonly form = new FormState();
  readonly result = signal<Result | null>(null);
  change = this.blank();
  /** What was simulated, so that applying saves exactly that. */
  private simulated: Record<string, unknown> | null = null;

  readonly data = computed(() => this.store.data()!);
  readonly open = computed(() => this.data().items.filter((i) => !i.closedAt));

  private blank() {
    return {
      windowId: '', reserve: null as number | null, goalId: '', priority: null as number | null,
      itemId: '', effort: null as number | null, at: '',
    };
  }

  windowName(id: string) {
    const window = this.data().windows.find((w) => w.id === id)!;
    return `${this.store.accountName(window.accountId)}, ${window.label}`;
  }

  private body(apply: boolean) {
    const change = this.change;
    return {
      windows: change.windowId && change.reserve !== null ? [{ id: change.windowId, reserve: change.reserve }] : [],
      goals: change.goalId && change.priority !== null ? [{ id: change.goalId, priority: change.priority }] : [],
      items: change.itemId && change.effort !== null ? [{ id: change.itemId, effort: Number(change.effort) }] : [],
      at: change.at ? new Date(change.at).toISOString() : null,
      apply,
    };
  }

  /** A changed input makes the shown result out of date. */
  edited() {
    this.result.set(null);
    this.simulated = null;
  }

  async simulate() {
    const body = this.body(false);
    await this.form.run(async () => {
      const result = await this.store.send<Result>('POST', '/simulations', body, 'Simulated. Nothing was changed.');
      this.simulated = body;
      this.result.set(result);
    });
  }

  async apply() {
    const body = { ...this.simulated, at: null, apply: true };
    if (await this.form.run(() => this.store.send('POST', '/simulations', body, 'Changes applied'))) this.reset();
  }

  reset() {
    this.change = this.blank();
    this.edited();
    this.form.reset();
  }
}
