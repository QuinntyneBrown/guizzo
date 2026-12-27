// Traces to: L2-001, L2-021, L2-068, L2-070, L2-071
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
test("L2-070#1 L2-021#2 L2-071#1 L2-068#3 sample fits exactly ten", async ({
  app,
  page,
}) => {
  await app.click("Load sample");
  const plan = page.locator('[aria-label="Plan"]');
  await expect(plan).toContainText("Regression · Scheduled");
  await expect(plan).toContainText("Unrelated · 1. No active goal");
  await expect(plan).toContainText("Too large · 8. short");
  await expect(plan.getByText(/Scheduled/)).toHaveCount(1);
  for (const profile of [
    "claude",
    "codex",
    "agy",
    "copilot",
    "weekly",
    "unknown",
    "Sample",
  ])
    await expect(
      page.getByText(profile, { exact: false }).first(),
    ).toBeVisible();
  await app.click("Remove sample");
  await expect(page.getByText("No goals yet")).toBeVisible();
});
test("L2-001#3 L2-001#4 pause, resume and archive", async ({ app, page }) => {
  await app.click("Load sample");
  const plan = page.locator('[aria-label="Plan"]');
  for (const [action, result] of [
    ["Pause", "1. No active goal"],
    ["Resume", "Scheduled"],
    ["Archive", "1. No active goal"],
  ]) {
    await app.click(action);
    await expect(plan).toContainText("Regression · " + result);
  }
  await expect(page.getByText(/Archived · Priority/)).toBeVisible();
});
