// Renders every design system page at 360 and 1280 px in light and dark, checks
// for sideways scrolling and axe findings, and drives it with a keyboard.
//
// Traces to: L2-061, L2-064, L2-066

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DesignSystemPage, systemPages } from '../pages/design-system.page.mjs';

const pages = systemPages();
const sizes = { 360: 800, 1280: 900 };

test('there is a design system to check', () => {
  expect(pages.length).toBeGreaterThan(60);
});

for (const file of pages) {
  for (const [width, height] of Object.entries(sizes)) {
    for (const theme of ['light', 'dark']) {
      test(`${file} fits and passes axe at ${width} px, ${theme}`, async ({ page }) => {
        const problems = [];
        page.on('pageerror', (error) => problems.push(error.message));
        await page.setViewportSize({ width: Number(width), height });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const site = new DesignSystemPage(page);
        await site.open(file, `?theme=${theme}`);
        await expect(site.heading).toBeVisible();
        expect(await site.overflow(), 'sideways scroll').toBeLessThanOrEqual(0);
        await expect(site.failedContrast()).toHaveCount(0);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        problems.push(...violations.map((v) => `${v.id}: ${v.nodes.slice(0, 5).map((n) => n.target).join(' ')}`));
        expect(problems).toEqual([]);
      });
    }
  }
}

for (const [width, height] of Object.entries(sizes)) {
  test.describe(`design system keyboard at ${width} px`, () => {
    test.use({ viewport: { width: Number(width), height }, colorScheme: 'light' });

    test('skips to the content', async ({ page }) => {
      const site = new DesignSystemPage(page);
      await site.open('foundations/color.html');
      await page.keyboard.press('Tab');
      await expect(site.skipLink).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(site.main).toBeFocused();
    });

    test('changes theme and keeps it on the next page', async ({ page }) => {
      const site = new DesignSystemPage(page);
      await site.open('index.html');
      await site.activate(site.themeToggle);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await site.open('components/button.html');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test('reaches a component from the index', async ({ page }) => {
      const site = new DesignSystemPage(page);
      await site.open('index.html');
      await site.activate(site.main.getByRole('link', { name: /^Dialog/ }).first());
      await expect(site.heading).toHaveText('Dialog');
    });
  });
}

test.describe('responsive examples', () => {
  test('the shell has a bottom bar on a phone and a side rail when wide', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const site = new DesignSystemPage(page);
    await site.open('foundations/responsive.html');
    const phone = site.frame('Shell on a phone, 360 px');
    const wide = site.frame('Shell from 720 px');
    await expect(phone.getByRole('button', { name: 'More' })).toBeVisible();
    await expect(wide.getByRole('button', { name: 'More' })).toHaveCount(0);
    await expect(wide.getByRole('link', { name: 'Settings' })).toBeVisible();
  });

  test('a dialog is a bottom sheet on a phone and centred when wide', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const site = new DesignSystemPage(page);
    await site.open('components/dialog.html');
    const gap = async (name) => {
      const frame = await site.frame(name).boundingBox();
      const dialog = await site.frame(name).getByRole('dialog').boundingBox();
      return Math.round(frame.y + frame.height - (dialog.y + dialog.height));
    };
    expect(await gap('Dialog on a phone, 360 px')).toBeLessThanOrEqual(1);
    expect(await gap('Dialog from 720 px')).toBeGreaterThan(20);
  });

  test('a forced focus state shows the ring', async ({ page }) => {
    const site = new DesignSystemPage(page);
    await site.open('components/button.html');
    await expect(site.main.locator('.btn[data-state="focus"]').first()).toHaveCSS('outline-style', 'solid');
  });
});

test.describe('live examples', () => {
  for (const width of [360, 1280]) {
    test(`none is blank and every anatomy marker shows at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const site = new DesignSystemPage(page);
      const problems = [];
      for (const file of pages) {
        await site.open(file);
        problems.push(...(await site.blankExamples()).map((problem) => `${file}: ${problem}`));
      }
      expect(problems).toEqual([]);
    });
  }
});
