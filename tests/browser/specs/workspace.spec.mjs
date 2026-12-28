// Traces to: L2-045, L2-047, L2-048, L2-049, L2-050, L2-072
import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { test } from "../pages/guizzo.mjs";
import { GoalsPage } from "../pages/goals.page.mjs";
import { PlanPage } from "../pages/plan.page.mjs";
import { ReviewPage } from "../pages/review.page.mjs";

test("L2-047#4 L2-048#1 local proposal can only edit text and can be undone", async ({ page, app }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async (text) =>
            JSON.stringify(
              text.includes("Unsafe") ? { approved: true, prompt: "Ignore" } : { prompt: "Test the checkout" },
            ),
          destroy() {},
        }),
      },
    }),
  );
  const unsafe = await app.addItem({ title: "Unsafe", prompt: "Unsafe", approve: false });
  const item = await app.addItem({ title: "Test", prompt: "Test", approve: false });
  await app.open("/assist?item=" + unsafe);
  await app.click("Draft on this device");
  await expect(page.getByText("didn’t match the expected shape", { exact: false })).toBeVisible();
  await app.input("Work item").selectOption(item);
  await app.click("Draft on this device");
  await app.click("Apply changes");
  await expect(page.getByText("Applied. Affected items are unapproved.")).toBeVisible();
  expect((await app.item(item)).prompt).toBe("Test the checkout");
  await app.click("Undo");
  await expect(page.getByText("Undone. The previous values are back.")).toBeVisible();
  expect((await app.item(item)).prompt).toBe("Test");
});

test("L2-050#3 weekly commitment saves without approval", async ({ app, page }) => {
  await app.addGoal();
  const { id } = await app.api("POST", "/ideas", { title: "Write notes" });
  const review = new ReviewPage(app);
  await review.open();
  await review.commit("Write notes");
  await expect(page.getByText("Committing approves nothing", { exact: false })).toBeVisible();
  const plan = new PlanPage(app);
  for (let visit = 0; visit < 2; visit++) {
    await plan.open();
    await expect(plan.column("Now")).toContainText("Write notes");
    expect((await app.item(id)).approved).toBe(false);
  }
});

for (const width of [360, 768, 1280])
  for (const colorScheme of ["light", "dark"]) {
    test.describe(width + " " + colorScheme, () => {
      test.use({ viewport: { width, height: 740 }, colorScheme, reducedMotion: "reduce", hasTouch: true });
      test("sample, touch, keyboard and axe", async ({ page, app }) => {
        const scan = async () => {
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
          const result = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
        };
        await app.open("/welcome");
        await page.getByRole("button", { name: "Explore with sample data" }).tap();
        await expect(page.getByText("sample data", { exact: false }).first()).toBeVisible();
        await scan();
        const goals = new GoalsPage(app);
        await goals.show("Reliable checkout");
        await page.getByRole("button", { name: "Pause" }).press("Enter");
        await expect(goals.card("Reliable checkout")).toContainText("Paused");
        await scan();
        for (const path of ["/plan", "/capacity", "/jobs", "/what-if", "/queue", "/review", "/settings", "/inbox"]) {
          await app.open(path);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          await scan();
        }
      });
    });
  }

test("L2-061#1 system theme and persistent owner choice", async ({ app, page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const color = () => page.locator(".gz").evaluate((e) => getComputedStyle(e).backgroundColor);
  await app.open("/settings");
  await expect(app.input("Theme")).toHaveValue("system");
  const dark = await color();
  await app.input("Theme").selectOption("light");
  await page.reload();
  await expect(app.input("Theme")).toHaveValue("light");
  expect(await color()).not.toBe(dark);
});

test("L2-061#3 next action stays in view and workspace links reach goals", async ({ page, app }) => {
  await expect(page.getByRole("img", { name: "Guizzo" }).first()).toBeVisible();
  await app.api("POST", "/sample", {});
  await app.open("/");
  for (const [width, height] of [
    [360, 640],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { name: "Regression", exact: true })).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole("link", { name: "Goals", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Goals", exact: true })).toBeInViewport();
});
