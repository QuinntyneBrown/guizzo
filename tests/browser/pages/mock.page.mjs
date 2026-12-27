// Page object for one static HTML mock opened from disk.

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const mocksDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs', 'mocks');

export class MockPage {
  constructor(page) {
    this.page = page;
    this.main = page.getByRole('main');
    this.heading = page.getByRole('heading', { level: 1 });
    this.dialog = page.getByRole('dialog');
    this.mainNav = page.getByRole('navigation', { name: 'Main' });
    this.more = page.getByRole('button', { name: 'More', exact: true });
    this.themeToggle = page.getByRole('button', { name: 'Toggle theme' });
    this.skipLink = page.getByRole('link', { name: 'Skip to content' });
  }

  async open(relative, query = '') {
    await this.page.goto(pathToFileURL(path.join(mocksDir, relative)).href + query);
  }

  /** The mock's path below docs/mocks, from the address bar. */
  location() {
    const current = fileURLToPath(this.page.url().split(/[?#]/)[0]);
    return path.relative(mocksDir, current).replaceAll('\\', '/');
  }

  button(name) {
    return this.page.getByRole('button', { name, exact: true });
  }

  link(name) {
    return this.main.getByRole('link', { name, exact: true });
  }

  /** A main navigation link, in the bar, the rail or the More menu. */
  destination(name) {
    return this.page.locator('.shell__link:visible').filter({ hasText: new RegExp(`^${name}$`) });
  }

  /** Move focus to `target` with Tab alone, then press Enter. */
  async activate(target) {
    await this.tabTo(target);
    await this.page.keyboard.press('Enter');
  }

  async tabTo(target) {
    await target.waitFor();
    for (let i = 0; i < 80; i += 1) {
      if (await target.evaluate((el) => el === document.activeElement)) return;
      await this.page.keyboard.press('Tab');
    }
    throw new Error(`Tab never reached ${target}`);
  }

  async focusIsInDialog() {
    return this.page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  }

  /** How far the page, its work area or its dialog scroll sideways, in px. */
  async overflow() {
    return this.page.evaluate(() => Math.max(0, ...[document.documentElement,
      ...document.querySelectorAll('.gz, .shell__main, .dialog, .panel')]
      .map((el) => el.scrollWidth - el.clientWidth)));
  }
}
