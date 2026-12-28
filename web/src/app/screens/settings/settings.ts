import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { request } from '../../core/api';
import { FormState } from '../../core/form';
import { Store } from '../../core/store';
import { Theme } from '../../core/theme';
import { Dialog } from '../../shared/dialog/dialog';

interface Test { ok: boolean; clientName: string | null; failure: string | null; remedy: string | null }

@Component({
  selector: 'app-settings',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  readonly store = inject(Store);
  readonly theme = inject(Theme);
  private readonly router = inject(Router);
  readonly connectionForm = new FormState();
  readonly accessForm = new FormState();
  readonly preferencesForm = new FormState();
  readonly tokenForm = new FormState();
  readonly dialog = signal<'token' | 'remove-token' | 'remove-sample' | null>(null);
  readonly test = signal<Test | null>(null);
  readonly testing = signal(false);
  readonly zones = Intl.supportedValuesOf('timeZone');
  token = '';
  connection = { address: '', authority: '', callbackUrl: '', callbackSecret: '' };
  access = { passphrase: '', certificate: '', certificateKey: '', host: '', port: 5168 as number | null };
  preferences = {
    zone: '', freshHours: 24 as number | null, minutes: 60 as number | null, maxCost: 0 as number | null,
    concurrency: 1 as number | null, providers: [] as string[],
  };

  readonly data = computed(() => this.store.data()!);

  constructor() {
    // Filled once; later refreshes must not overwrite what is being typed.
    const ready = effect(() => {
      if (!this.store.data()) return;
      untracked(() => this.fill());
      ready.destroy();
    });
  }

  private fill() {
    const { connection, settings } = this.data();
    this.connection = {
      address: connection.address, authority: connection.authority, callbackUrl: connection.callbackUrl, callbackSecret: '',
    };
    this.access = {
      passphrase: '', certificate: settings.access.certificate, certificateKey: settings.access.certificateKey,
      host: settings.access.host, port: settings.access.port,
    };
    this.preferences = {
      zone: this.store.zone(), freshHours: settings.freshHours, minutes: settings.limits.maxTimeSeconds / 60,
      maxCost: settings.limits.maxCost, concurrency: settings.limits.concurrency, providers: [...settings.providers],
    };
  }

  saveConnection() {
    this.test.set(null);
    return this.connectionForm.run(() => this.store.send('PUT', '/settings/connection', this.connection, 'Connection saved'));
  }

  async testConnection() {
    if (!(await this.saveConnection())) return;
    this.testing.set(true);
    await this.connectionForm.run(async () =>
      this.test.set(await this.store.send<Test>('POST', '/connection/test', {}, 'Connection tested')),
    );
    this.testing.set(false);
  }

  openToken() {
    this.token = '';
    this.tokenForm.reset();
    this.dialog.set('token');
  }

  async saveToken() {
    const body = { token: this.token };
    if (await this.tokenForm.run(() => this.store.send('PUT', '/settings/token', body, 'Token saved'))) {
      this.token = '';
      this.test.set(null);
      this.dialog.set(null);
    }
  }

  async removeToken() {
    if (await this.tokenForm.run(() => this.store.send('DELETE', '/settings/token', undefined, 'Token removed'))) {
      this.test.set(null);
      this.dialog.set(null);
    }
  }

  async saveAccess(enabled: boolean) {
    const body = { ...this.access, enabled, passphrase: this.access.passphrase || null };
    if (await this.accessForm.run(() => this.store.send('PUT', '/settings/access', body, 'Saved. Restart Guizzo to apply it.')))
      this.access.passphrase = '';
  }

  async signOut() {
    await request('POST', '/sign-out', {});
    await this.router.navigateByUrl('/sign-in');
  }

  toggle(id: string, on: boolean) {
    const providers = this.preferences.providers.filter((p) => p !== id);
    this.preferences.providers = on ? [...providers, id] : providers;
  }

  savePreferences() {
    const form = this.preferences;
    void this.preferencesForm.run(async () => {
      await this.store.send('PUT', '/settings/planning', {
        providers: form.providers, concurrency: form.concurrency ?? 0,
        maxTimeSeconds: Math.round((form.minutes ?? 0) * 60), maxCost: form.maxCost ?? -1, freshHours: form.freshHours ?? 0,
      }, 'Preferences saved');
      await this.store.send('PUT', '/settings/zone', { zone: form.zone }, 'Preferences saved');
    });
  }

  async removeSample() {
    if (await this.preferencesForm.run(() => this.store.send('DELETE', '/sample', undefined, 'Sample data removed')))
      this.dialog.set(null);
  }
}
