import { Pages } from '../../core/pages';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Item } from '../../core/model';
import { Store } from '../../core/store';
import { inInbox, toInput } from '../../core/work';
import { Dialog } from '../../shared/dialog/dialog';

@Component({
  selector: 'app-inbox',
  imports: [Dialog, FormsModule, RouterLink],
  templateUrl: './inbox.html',
  styleUrl: './inbox.scss',
})
export class Inbox {
  readonly pages = new Pages();
  readonly store = inject(Store);
  readonly form = new FormState();
  readonly linking = signal<Item | null>(null);
  idea = '';
  link = { featureId: '', contribution: 2 as number | null, value: 3 as number | null, effort: 3, check: '' };

  readonly data = computed(() => this.store.data()!);
  readonly ideas = computed(() => this.data().items.filter(inInbox));

  async capture() {
    if (await this.form.run(() => this.store.send('POST', '/ideas', { title: this.idea }, 'Idea saved'))) this.idea = '';
  }

  openLink(item: Item) {
    this.form.reset();
    this.link = {
      featureId: this.data().features[0]?.id ?? '', contribution: 2, value: 3, effort: 3, check: '',
    };
    this.linking.set(item);
  }

  featureName(featureId: string) {
    const feature = this.data().features.find((f) => f.id === featureId)!;
    const milestone = this.data().milestones.find((m) => m.id === feature.milestoneId);
    return `${feature.title}, in ${this.store.goalTitle(milestone?.goalId)}`;
  }

  async add() {
    const item = this.linking()!;
    const body = {
      ...toInput(this.store.item(item.id)!), featureId: this.link.featureId || null,
      contribution: this.link.contribution, value: this.link.value, effort: Number(this.link.effort),
      checks: [this.link.check], ready: true, horizon: 'Next',
    };
    if (await this.form.run(() => this.store.send('PUT', `/work/${item.id}`, body, 'Moved out of the inbox')))
      this.linking.set(null);
  }
}
