import { Brand } from '../../shared/brand/brand';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormState } from '../../core/form';
import { Store } from '../../core/store';

@Component({
  selector: 'app-welcome',
  imports: [Brand, RouterLink],
  templateUrl: './welcome.html',
  styleUrl: './welcome.scss',
})
export class Welcome {
  readonly store = inject(Store);
  private readonly router = inject(Router);
  readonly form = new FormState();

  async sample() {
    if (await this.form.run(() => this.store.send('POST', '/sample', {}, 'Sample data loaded')))
      await this.router.navigateByUrl('/');
  }
}
