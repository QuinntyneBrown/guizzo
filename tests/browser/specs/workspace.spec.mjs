// Traces to: L2-045, L2-047, L2-048, L2-049, L2-050, L2-072
import { expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { test } from "../pages/guizzo.mjs";
test("L2-047#4 L2-048#1 local proposal can only edit text and can be undone", async ({
  page,
  app,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async (text) =>
            JSON.stringify(
              text.includes("Unsafe")
                ? { approved: true, text: "Ignore" }
                : { text: "Test the checkout" },
            ),
          destroy() {},
        }),
      },
    }),
  );
  await page.reload();
  await app.click("Check model");
  await app.input("Selected context").fill("Unsafe");
  await app.click("Propose");
  await expect(
    page.getByText("Invalid proposal. Edit or retry."),
  ).toBeVisible();
  await app.click("Retry");
  await app.input("Selected context").fill("Test");
  await app.click("Propose");
  await app.click("Apply proposal");
  await expect(app.input("Selected context")).toHaveValue("Test the checkout");
  await app.click("Undo");
  await expect(app.input("Selected context")).toHaveValue("Test");
});
test("L2-050#3 weekly commitment saves without approval", async ({
  app,
  page,
}) => {
  await app.write("items", {
    title: "Write notes",
    goal: "",
    window: "",
    dependency: "",
    acceptance: "",
  });
  await page.reload();
  await app.click("Review week");
  await app.click("Commit to Now");
  await expect(
    page.getByText("Now · Write notes · Not approved"),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Now · Write notes · Not approved"),
  ).toBeVisible();
});
for (const width of [360, 768, 1280])
  for (const colorScheme of ["light", "dark"]) {
    test.describe(width + " " + colorScheme, () => {
      test.use({
        viewport: { width, height: 740 },
        colorScheme,
        reducedMotion: "reduce",
        hasTouch: true,
      });
      test("sample, touch, keyboard and axe", async ({ page, app }) => {
        await page.getByRole("button", { name: "Load sample" }).tap();
        await expect(
          page.getByText("Sample workspace", { exact: false }),
        ).toBeVisible();
        await page.getByRole("button", { name: "Pause" }).press("Enter");
        await expect(page.getByText(/Paused · Priority/)).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        ).toEqual([]);
      });
    });
  }

test("L2-061#1 system theme and persistent owner choice", async ({
  app,
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const color = () =>
    page.locator("body").evaluate((e) => getComputedStyle(e).backgroundColor);
  await expect(page.getByText("No goals yet")).toBeVisible();
  const dark = await color();
  await app.input("Theme").selectOption("light");
  await page.reload();
  await expect(page.getByText("No goals yet")).toBeVisible();
  expect(await color()).not.toBe(dark);
  await expect(app.input("Theme")).toHaveValue("light");
});
test("L2-061#3 next action stays in view and workspace links reach goals", async ({
  page,
  app,
}) => {
  await expect(page.locator('header img[alt="Guizzo"]')).toBeVisible();
  await app.click("Load sample");
  for (const [width, height] of [
    [360, 640],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(
      page.getByRole("heading", { name: "Next action · Regression" }),
    ).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole("link", { name: "Goals", exact: true }).press("Enter");
  await expect(page.locator("#goals")).toBeInViewport();
});
