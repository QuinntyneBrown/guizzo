// Page object for one design system page opened from disk.

import { readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const systemDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs', 'design-system');

/** Every page, as a path below docs/design-system. */
export const systemPages = () => (existsSync(path.join(systemDir, 'index.html')) ? ['index.html'] : [])
  .concat(['foundations', 'components', 'patterns'].flatMap((folder) => {
    const dir = path.join(systemDir, folder);
    return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => `${folder}/${f}`) : [];
  }));

export class DesignSystemPage {
  constructor(page) {
    this.page = page;
    this.main = page.getByRole('main');
    this.heading = page.getByRole('heading', { level: 1 });
    this.nav = page.getByRole('navigation', { name: 'Design system' });
    this.themeToggle = this.nav.getByRole('button', { name: /Dark|Light/ });
    this.skipLink = page.getByRole('link', { name: 'Skip to content', exact: true }).first();
  }

  async open(relative, query = '') {
    await this.page.goto(pathToFileURL(path.join(systemDir, relative)).href + query);
  }

  /** A group of navigation links; groups are collapsed on narrow screens. */
  group(name) {
    return this.nav.locator('summary').filter({ hasText: name });
  }

  /** Move focus to `target` with Tab alone, then press Enter. */
  async activate(target) {
    await target.waitFor();
    for (let i = 0; i < 120; i += 1) {
      if (await target.evaluate((el) => el === document.activeElement)) {
        await this.page.keyboard.press('Enter');
        return;
      }
      await this.page.keyboard.press('Tab');
    }
    throw new Error(`Tab never reached ${target}`);
  }

  /** A fixed-width product frame showing a responsive example. */
  frame(name) {
    return this.page.getByRole('region', { name, exact: true });
  }

  async overflow() {
    return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }

  /** Examples that render nothing or clip their panel, and hidden anatomy markers. */
  async blankExamples() {
    return this.page.evaluate(() => {
      const shown = (el) => el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
      const blank = [...document.querySelectorAll('.gz--example')]
        .filter((box) => ![...box.querySelectorAll('*')].some(shown))
        .map((box) => `blank example "${box.textContent.trim().slice(0, 40)}"`);
      const hidden = [...document.querySelectorAll('.ds-anatomy__figure [data-part]')]
        .filter((el) => !shown(el))
        .map((el) => `hidden anatomy part ${el.getAttribute('data-part')}`);
      const clipped = [...document.querySelectorAll('.gz--example .shell__more')]
        .filter((el) => shown(el) && el.getBoundingClientRect().top < el.closest('.gz--example').getBoundingClientRect().top)
        .map(() => 'clipped More panel');
      return blank.concat(hidden, clipped);
    });
  }

  failedContrast() {
    return this.page.locator('[data-contrast][data-pass="false"]');
  }
}
