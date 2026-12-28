// Traces to: L2-062
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { NextPage } from "../pages/next.page.mjs";
import { fill } from "../pages/volume.mjs";

test.describe.configure({ timeout: 180_000 });

const timed = async (work) => {
  const started = performance.now();
  await work();
  return performance.now() - started;
};

test("L2-062#1 API reads answer within 500 ms at the 95th percentile", async ({ app }) => {
  const seed = await fill(app);
  expect((await app.state()).items).toHaveLength(1000);
  const reads = ["/workspace", "/workspace", "/workspace", "/review", `/plan/explanation/${seed.item}`];
  const times = [];
  for (let i = 0; i < 100; i++) times.push(await timed(() => app.api("GET", reads[i % reads.length])));
  times.sort((a, b) => a - b);
  expect(times[94]).toBeLessThanOrEqual(500);
});

test("L2-062#2 a recalculation takes at most 2 seconds and the screen still responds", async ({ app, page }) => {
  const seed = await fill(app);
  await new NextPage(app).open();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const change = await timed(async () => {
    await app.prefer(seed.item, "pin");
    expect((await app.state()).plan.placements[0].itemId).toBe(seed.item);
  });
  expect(change).toBeLessThanOrEqual(2000);
  const saving = app.prefer(seed.item, "restore");
  const respond = await timed(async () => {
    await page.getByRole("link", { name: "Plan", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Plan" })).toBeVisible();
  });
  await saving;
  expect(respond).toBeLessThanOrEqual(2000);
});

test("L2-062#3 the next action shows within 2.5 seconds with an empty cache", async ({ app, browser }) => {
  await fill(app);
  const times = [];
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext();
    const page = await context.newPage();
    times.push(
      await timed(async () => {
        await page.goto(app.url);
        await expect(page.getByRole("region", { name: "Next action" })).toBeVisible();
      }),
    );
    await context.close();
  }
  expect(Math.max(...times)).toBeLessThanOrEqual(2500);
});

test("L2-062#4 lists over 100 items are paged", async ({ app, page }) => {
  const seed = await fill(app);
  const longest = () =>
    page.evaluate(() =>
      Math.max(0, ...[...document.querySelectorAll("ul, ol, fieldset, tbody")].map((l) => l.querySelectorAll(":scope > li, :scope > label, :scope > tr").length)),
    );
  for (const path of ["/", "/plan", "/inbox", "/what-if", "/review", "/jobs", "/goals", "/work/" + seed.item]) {
    await app.open(path);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
    expect(await longest(), path).toBeLessThanOrEqual(100);
  }
  for (const [path, trigger] of [["/", "Pin something else"], ["/review", "Commit next week"], ["/work/" + seed.item, "Edit"]]) {
    await app.open(path);
    await page.getByRole("button", { name: trigger, exact: true }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await longest(), trigger).toBeLessThanOrEqual(100);
  }
  await app.open("/inbox");
  await page.getByRole("button", { name: "Show more" }).click();
  await expect.poll(longest).toBe(150);
});
