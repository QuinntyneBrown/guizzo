import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormState } from '../../core/form';
import { Account, Window } from '../../core/model';
import { Store, number } from '../../core/store';
import { Dialog } from '../../shared/dialog/dialog';
import { Tide } from '../../shared/tide/tide';

type DialogName = 'window' | 'remaining' | 'account' | 'calibration' | 'history';

@Component({
  selector: 'app-capacity',
  imports: [Dialog, FormsModule, Tide],
  templateUrl: './capacity.html',
  styleUrl: './capacity.scss',
})
export class Capacity {
  readonly store = inject(Store);
  readonly number = number;
  readonly form = new FormState();
  readonly dialog = signal<DialogName | null>(null);
  readonly units = ['requests', 'credits', 'tokens', 'percent', 'minutes', 'cost'];
  readonly zones = Intl.supportedValuesOf('timeZone');
  window = this.blank();
  editing: string | null = null;
  readonly target = signal<string | null>(null);
  remaining: number | null = null;
  provider = 'codex';
  accountId = '';
  calibration = { provider: 'claude', fromUnit: 'turns', toUnit: 'requests', factor: null as number | null };
  corrections: Record<number, number | null> = {};

  readonly data = computed(() => this.store.data()!);
  readonly selected = computed(() => this.data().windows.find((w) => w.id === this.target()));

  private blank() {
    return {
      provider: 'codex', account: '', label: '', unit: 'requests', currency: 'EUR', allowance: null as number | null,
      reserve: 0, reset: '', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, renews: false, hours: 168,
      remaining: null as number | null, version: null as number | null,
    };
  }

  accounts(provider: string) {
    return this.data().accounts.filter((a) => a.provider === provider);
  }

  windows(account: Account) {
    return this.data().windows.filter((w) => w.accountId === account.id);
  }

  forecast(window: Window) {
    const forecast = this.data().plan.forecasts.find((f) => f.windowId === window.id);
    return forecast?.projectedUnused === null || forecast === undefined
      ? 'Projected unused: unknown'
      : `Forecast unused at reset: ${number(forecast.projectedUnused)} ${window.unit}`;
  }

  usage(window: Window) {
    return this.data().usage.filter((u) => u.windowId === window.id && !u.superseded);
  }

  calibrationText(id: string | null) {
    const found = this.data().calibrations.find((c) => c.id === id);
    return found ? `1 ${found.fromUnit} = ${found.factor} ${found.toUnit} for ${found.provider}` : '';
  }

  efficiency(window: Window, period: { allowance: number | null; reserve: number; used: number | null }) {
    if (period.allowance === null || period.used === null) return 'unknown';
    const usable = period.allowance - period.reserve;
    return `allowance ${number(period.allowance)}, used ${number(period.used)} of ${number(usable)} usable, ${number(Math.max(0, usable - period.used))} unused`;
  }

  private open(name: DialogName, target: string | null = null) {
    this.form.reset();
    this.target.set(target);
    this.dialog.set(name);
  }

  add(provider = 'codex') {
    this.editing = null;
    this.window = { ...this.blank(), provider, account: this.accounts(provider)[0]?.label ?? '' };
    this.open('window');
  }

  edit(window: Window) {
    const account = this.data().accounts.find((a) => a.id === window.accountId)!;
    this.editing = window.id;
    const local = window.reset ? this.localInput(window.reset) : '';
    this.window = {
      provider: account.provider, account: account.label, label: window.label, unit: window.unit,
      currency: window.currency ?? 'EUR', allowance: window.allowance, reserve: window.reserve, reset: local,
      zone: window.zone, renews: window.renewHours > 0, hours: window.renewHours || 168, remaining: null,
      version: window.version,
    };
    this.open('window', window.id);
  }

  private localInput(instant: string) {
    const date = new Date(instant);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }

  async saveWindow() {
    const form = this.window;
    const done = await this.form.run(async () => {
      let account = this.data().accounts.find((a) => a.provider === form.provider && a.label === form.account.trim())?.id;
      account ??= (await this.store.send<{ id: string }>('POST', '/accounts', { provider: form.provider, label: form.account }, 'Account added')).id;
      const body = {
        accountId: account, label: form.label, unit: form.unit, currency: form.unit === 'cost' ? form.currency : null,
        allowance: form.allowance, reserve: form.reserve ?? 0, zone: form.zone, renewHours: form.renews ? form.hours : 0,
        reset: form.reset ? new Date(form.reset).toISOString() : null, remaining: form.remaining, version: form.version,
      };
      await this.store.send(this.editing ? 'PUT' : 'POST', this.editing ? `/windows/${this.editing}` : '/windows', body, 'Window saved');
    });
    if (done) this.dialog.set(null);
  }

  update(window: Window) {
    this.remaining = window.balance.remaining;
    this.open('remaining', window.id);
  }

  async saveRemaining() {
    const path = `/windows/${this.target()}/observations`;
    if (await this.form.run(() => this.store.send('POST', path, { remaining: this.remaining }, 'Figure saved')))
      this.dialog.set(null);
  }

  change(provider: string) {
    this.provider = provider;
    this.accountId = this.accounts(provider).find((a) => a.confirmed)?.id ?? this.accounts(provider)[0]?.id ?? '';
    this.open('account');
  }

  async confirm() {
    const path = `/accounts/${this.accountId}/confirmation`;
    if (await this.form.run(() => this.store.send('PUT', path, { confirmed: true }, 'Account confirmed')))
      this.dialog.set(null);
  }

  calibrations() {
    this.open('calibration');
  }

  async saveCalibration() {
    const body = { ...this.calibration, factor: this.calibration.factor ?? 0 };
    if (await this.form.run(() => this.store.send('POST', '/calibrations', body, 'Calibration saved')))
      this.dialog.set(null);
  }

  history(window: Window) {
    this.corrections = {};
    this.open('history', window.id);
  }

  correct(id: number) {
    void this.form.run(() => this.store.send('PUT', `/usage/${id}`, { amount: this.corrections[id] ?? -1 }, 'Usage corrected'));
  }

  move(id: number) {
    void this.form.run(() => this.store.send('POST', `/usage/${id}/move`, {}, 'Usage moved'));
  }
}
