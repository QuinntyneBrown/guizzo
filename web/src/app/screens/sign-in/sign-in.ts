import { Brand } from '../../shared/brand/brand';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FormState } from '../../core/form';
import { request } from '../../core/api';
import { Store } from '../../core/store';

@Component({
  selector: 'app-sign-in',
  imports: [Brand, FormsModule],
  templateUrl: './sign-in.html',
  styleUrl: './sign-in.scss',
})
export class SignIn {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly form = new FormState();
  passphrase = '';

  async submit() {
    const done = await this.form.run(() => request('POST', '/sign-in', { passphrase: this.passphrase }));
    this.passphrase = '';
    if (!done) return;
    await this.store.refresh();
    await this.router.navigateByUrl('/');
  }
}
