import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { request } from '../../core/api';
import { FormState } from '../../core/form';
import { Store } from '../../core/store';
import { Dialog } from '../../shared/dialog/dialog';

interface Workflow { id: string; title: string; parameters: { name: string; required: boolean }[] }
interface Step { step: number; title: string; kind: string; status: string }

@Component({
  selector: 'app-queue',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './queue.html',
  styleUrl: './queue.scss',
})
export class Queue {
  readonly store = inject(Store);
  readonly form = new FormState();
  readonly dialog = signal<'enable' | 'start' | null>(null);
  /** Undefined while asking Tutti, null when it can't say. */
  readonly workflows = signal<Workflow[] | null | undefined>(undefined);
  readonly workflow = signal<Workflow | null>(null);
  limits = {
    providers: [] as string[], repositories: [] as string[], maxJobs: null as number | null,
    maxAmount: null as number | null, concurrency: null as number | null, expires: '',
  };
  parameters: Record<string, string> = {};
  unknown = false;
  unstoppable = false;

  readonly data = computed(() => this.store.data()!);
  readonly queue = computed(() => this.data().settings.queue);
  readonly stopped = computed(() => this.data().settings.stopped);
  readonly state = computed(() => (!this.queue().enabled ? 'Off' : this.stopped() ? 'Paused' : 'On'));
  readonly repositories = computed(() => [...new Set(this.data().items.map((i) => i.repository).filter(Boolean))]);

  /** What the queue would take next, in plan order, and why it would skip the rest. */
  readonly upcoming = computed(() =>
    this.data().plan.placements
      .filter((p) => !p.open && (p.scheduled || p.constraint === 3))
      .slice(0, 10)
      .map((p) => ({
        id: p.itemId,
        title: p.title,
        note: !p.scheduled ? 'not yet approved: skipped'
          : !this.queue().providers.includes(p.provider!) ? 'provider not allowed: skipped'
          : p.wait ? 'waits for the open job' : '',
      })),
  );

  constructor() {
    void this.load();
  }

  async load() {
    try {
      this.workflows.set((await request<{ workflows: Workflow[] | null }>('GET', '/workflows')).workflows);
    } catch {
      this.workflows.set(null);
    }
  }

  steps(json: string): Step[] {
    return JSON.parse(json || '[]') as Step[];
  }

  openEnable() {
    this.form.reset();
    this.limits = {
      providers: [], repositories: [], maxJobs: null, maxAmount: null, concurrency: null, expires: '',
    };
    this.dialog.set('enable');
  }

  toggle(list: string[], value: string, on: boolean) {
    const index = list.indexOf(value);
    if (on && index < 0) list.push(value);
    if (!on && index >= 0) list.splice(index, 1);
  }

  async enable() {
    const body = {
      ...this.limits, enabled: true,
      expires: this.limits.expires ? new Date(this.limits.expires).toISOString() : null,
    };
    const done = await this.form.run(async () => {
      await this.store.send('PUT', '/queue', body, 'Queue turned on');
      if (this.stopped()) await this.store.send('POST', '/dispatch/stop', { stopped: false }, 'Queue turned on');
    });
    if (done) this.dialog.set(null);
  }

  off() {
    void this.form.run(() => this.store.send('PUT', '/queue', { enabled: false }, 'Queue turned off'));
  }

  stop() {
    void this.form.run(() =>
      this.store.send('POST', '/dispatch/stop', { stopped: true }, 'Dispatch stopped. Running jobs continue.'),
    );
  }

  review(workflow: Workflow) {
    this.form.reset();
    this.parameters = {};
    this.unknown = this.unstoppable = false;
    this.workflow.set(workflow);
    this.dialog.set('start');
  }

  body() {
    return JSON.stringify({ parameters: this.parameters }, null, 2);
  }

  async start() {
    const body = { parameters: this.parameters, accepted: this.unknown && this.unstoppable };
    const path = `/workflows/${this.workflow()!.id}/start`;
    if (await this.form.run(() => this.store.send('POST', path, body, 'Workflow start sent')))
      this.dialog.set(null);
  }
}
