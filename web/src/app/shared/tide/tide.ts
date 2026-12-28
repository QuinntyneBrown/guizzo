import { Component, computed, inject, input } from '@angular/core';
import { Window } from '../../core/model';
import { Store, number } from '../../core/store';

/** One allowance window: what is used, held, free and kept back, in words and as a bar. */
@Component({ selector: 'app-tide', templateUrl: './tide.html', styleUrl: './tide.scss' })
export class Tide {
  readonly store = inject(Store);
  readonly window = input.required<Window>();
  readonly number = number;

  readonly name = computed(() => `${this.store.accountName(this.window().accountId)} · ${this.window().label}`);

  readonly unit = computed(() => {
    const window = this.window();
    return window.unit === 'cost' ? (window.currency ?? 'cost') : window.unit === 'percent' ? '%' : window.unit;
  });

  readonly bar = computed(() => {
    const { balance, allowance } = this.window();
    const total = allowance ?? Math.max(balance.remaining ?? 0, balance.held + balance.reserve);
    if (balance.remaining === null || !total) return null;
    const part = (amount: number) => Math.max(0, Math.min(100, (100 * amount) / total));
    const held = part(Math.min(balance.held, balance.remaining));
    const reserve = part(Math.min(balance.reserve, Math.max(0, balance.remaining - balance.held)));
    return { used: part(total - balance.remaining), held, reserve, free: Math.max(0, part(balance.remaining) - held - reserve) };
  });

  readonly resets = computed(() => {
    const window = this.window();
    if (!window.reset) return 'Reset unknown.';
    const local = this.store.zone() === window.zone ? '' : `, ${this.store.when(window.reset)} your time`;
    return `Resets ${this.store.when(window.reset, window.zone)} ${window.zone}${local}, in ${this.store.until(window.reset)}.`;
  });

  readonly source = computed(() => {
    const { balance } = this.window();
    if (balance.ageHours === null) return 'No figure yet.';
    const origin = balance.source === 'manual' ? 'Entered by you' : balance.source === 'tutti-run' ? 'From a run' : 'Estimated';
    const calibration = balance.calibrationId ? ' Uses your calibration.' : '';
    const unconfirmed = balance.unconfirmed ? ' Includes unconfirmed usage.' : '';
    return `${origin} ${this.store.span(balance.ageHours)} ago.${calibration}${unconfirmed}`;
  });
}
