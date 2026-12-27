// Renders every HTML mock and drives the journeys through them with a keyboard.
// Every mock is checked for sideways scrolling at each width and theme. axe runs
// on every mock in light at 360 px and dark at 1280 px, and on each screen's
// first state everywhere. MOCKS_FULL=1 runs axe on the whole matrix.
//
// Traces to: L2-061, L2-064, L2-065, L2-072

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { MockPage, mocksDir } from '../pages/mock.page.mjs';

const manifestFile = path.join(mocksDir, 'manifest.json');
const screens = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')).screens : [];
const paths = (screen) => screen.states.map((state) => `${screen.kind}s/${screen.id}/${state}.html`);
const sizes = { 360: 740, 768: 1024, 1280: 900 };
const themes = ['light', 'dark'];
const runsAxe = (index, width, theme) => !!process.env.MOCKS_FULL || index === 0
  || (width === '360' && theme === 'light') || (width === '1280' && theme === 'dark');
const findings = async (page) => (await new AxeBuilder({ page }).exclude('.mock-bar')
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations
  .map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);

test('there are mocks to check', () => {
  expect(screens.length).toBeGreaterThan(15);
});

for (const screen of screens) {
  for (const [width, height] of Object.entries(sizes)) {
    for (const theme of themes) {
      test(`${screen.kind} ${screen.id} fits and passes axe at ${width} px, ${theme}`, async ({ page }) => {
        test.slow();
        await page.setViewportSize({ width: Number(width), height });
        const mock = new MockPage(page);
        const problems = [];
        page.on('pageerror', (error) => problems.push(error.message));
        for (const [index, file] of paths(screen).entries()) {
          await mock.open(file, `?theme=${theme}`);
          await expect(mock.main).toBeVisible();
          if (await mock.overflow() > 1) problems.push(`${file}: scrolls sideways`);
          if (runsAxe(index, width, theme)) {
            problems.push(...(await findings(page)).map((finding) => `${file}: ${finding}`));
          }
        }
        expect(problems).toEqual([]);
      });
    }
  }
}

const destinations = {
  Next: 'next-action', Plan: 'plan', Capacity: 'capacity', Jobs: 'jobs', Goals: 'goals', Inbox: 'inbox',
  'What if': 'what-if', Queue: 'queue', Assist: 'assist', Review: 'weekly-review', Settings: 'settings',
};

for (const [width, height] of Object.entries(sizes)) {
  for (const theme of themes) {
    test.describe(`keyboard at ${width} px, ${theme}`, () => {
      test.use({ viewport: { width: Number(width), height } });

      test('reaches every destination through the main navigation', async ({ page }) => {
        test.slow(); // Eleven pages, each reached by Tab alone.
        const mock = new MockPage(page);
        await mock.open('pages/next-action/default.html', `?theme=${theme}`);
        for (const [name, id] of Object.entries(destinations)) {
          if (!(await mock.destination(name).count())) {
            await mock.activate(mock.more);
            await expect(mock.more).toHaveAttribute('aria-expanded', 'true');
          }
          await mock.activate(mock.destination(name));
          await expect(page).toHaveURL(new RegExp(`pages/${id}/default\\.html\\?theme=${theme}`));
          await expect(mock.heading).toBeVisible();
        }
      });

      test('sends the approved work and follows the job', async ({ page }) => {
        const mock = new MockPage(page);
        await mock.open('pages/next-action/default.html', `?theme=${theme}`);
        await mock.activate(mock.link('Review and send'));
        await expect(mock.heading).toHaveText('Review before sending');
        await mock.activate(mock.button('Send to Tutti'));
        await expect(mock.button('Sending…')).toBeDisabled();
        await mock.activate(mock.button('Show the answer'));
        await mock.activate(mock.link('Follow the job'));
        await expect(mock.heading).toHaveText('Jobs');
      });

      test('keeps focus in a dialog, closes it with Escape and returns focus', async ({ page }) => {
        const mock = new MockPage(page);
        await mock.open('pages/next-action/default.html', `?theme=${theme}`);
        await mock.activate(mock.button('Defer'));
        await expect(mock.dialog).toBeVisible();
        expect(await mock.focusIsInDialog()).toBe(true);
        for (let i = 0; i < 8; i += 1) {
          await page.keyboard.press(i < 5 ? 'Tab' : 'Shift+Tab');
          expect(await mock.focusIsInDialog()).toBe(true);
        }
        await page.keyboard.press('Escape');
        await expect(mock.dialog).toHaveCount(0);
        expect(mock.location()).toBe('pages/next-action/default.html');
        await expect(mock.button('Defer')).toBeFocused();
      });
    });
  }
}

test.describe('interactions', () => {
  test('the skip link is first and moves to the work area', async ({ page }) => {
    const mock = new MockPage(page);
    await mock.open('pages/plan/default.html');
    await page.keyboard.press('Tab');
    await expect(mock.skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(mock.main).toBeFocused();
  });

  test('the theme toggle changes the theme and keeps it', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const mock = new MockPage(page);
    await mock.open('pages/goals/default.html');
    await mock.activate(mock.themeToggle);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await mock.activate(mock.destination('Plan'));
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('reordering the plan changes the order and says so', async ({ page }) => {
    const mock = new MockPage(page);
    await mock.open('pages/plan/list.html');
    await mock.activate(mock.button('Move Write the CSV import guide up'));
    await expect(mock.main.getByRole('status')).toContainText('to position 1. Order saved.');
    await expect(mock.main.getByRole('listitem').first()).toContainText('Write the CSV import guide');
  });

  test('sign in can be submitted with Enter', async ({ page }) => {
    const mock = new MockPage(page);
    await mock.open('pages/sign-in/default.html');
    await mock.main.getByLabel('Passphrase').fill('sample passphrase');
    await page.keyboard.press('Enter');
    await expect(mock.button('Signing in…')).toBeDisabled();
  });

  test('motion stops when reduced motion is preferred', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const mock = new MockPage(page);
    await mock.open('pages/next-action/default.html');
    await expect(page.locator('.fish--flick')).toHaveCSS('animation-name', 'none');
  });
});
