import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError, request } from '../../core/api';
import { FormState } from '../../core/form';
import { Dispatch, Fit } from '../../core/model';
import { Store, number } from '../../core/store';

interface Preview {
  id: string; itemId: string; title: string; body: string; status: string; jobId: string | null; sample: boolean;
  destination: string; configured: boolean; provider: string; account: string; holds: Fit[];
  timeLimitSeconds: number; publish: boolean; key: string;
}

@Component({
  selector: 'app-send-preview',
  imports: [RouterLink],
  templateUrl: './send-preview.html',
  styleUrl: './send-preview.scss',
})
export class SendPreview {
  readonly store = inject(Store);
  readonly number = number;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly form = new FormState();
  readonly preview = signal<Preview | null>(null);
  readonly failure = signal('');
  readonly sent = signal<Dispatch | null>(null);
  readonly sending = signal(false);
  /** True when the preview belongs to a dispatch that had already left. */
  readonly already = signal(false);

  readonly data = computed(() => this.store.data()!);
  readonly held = computed(() => this.data().reservations.filter((r) => r.dispatchId === this.preview()?.id));
  readonly job = computed(() => this.data().dispatches.find((d) => d.id === this.preview()?.id) ?? this.sent());

  constructor() {
    void this.load();
  }

  async load() {
    this.failure.set('');
    const itemId = this.route.snapshot.paramMap.get('id')!;
    const existing = this.route.snapshot.queryParamMap.get('preview');
    try {
      const preview = existing
        ? await request<Preview>('GET', `/dispatch/previews/${existing}`)
        : await request<Preview>('POST', '/dispatch/previews', { itemId });
      this.already.set(preview.status !== 'preview');
      this.preview.set(preview);
      // A reload shows the same dispatch rather than preparing a second one.
      if (!existing)
        await this.router.navigate([], { queryParams: { preview: preview.id }, replaceUrl: true });
    } catch (error) {
      const failure = error as ApiError;
      this.failure.set(failure.errors['item'] ?? failure.message);
    }
  }

  window(fit: Fit) {
    return `${number(fit.amount)} of ${number(fit.available)} available ${fit.unit}${fit.estimated ? ' (estimated)' : ''}`;
  }

  async send() {
    this.sending.set(true);
    await this.form.run(async () => {
      this.sent.set(await this.store.send<Dispatch>('POST', `/dispatch/${this.preview()!.id}/confirm`, {}, 'Sent'));
    });
    this.sending.set(false);
  }

  async cancel() {
    await this.form.run(() => request('DELETE', `/dispatch/previews/${this.preview()!.id}`));
    await this.router.navigateByUrl('/');
  }
}
