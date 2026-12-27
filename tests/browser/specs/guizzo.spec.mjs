// Traces to: L2-001, L2-002, L2-068
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
test("L2-001#1 L2-002#1 L2-002#2 L2-068#2 empty start, persist, check in", async ({
  app,
  page,
}) => {
  await expect(page.getByText("No goals yet")).toBeVisible();
  await app.goal();
  const card = page.locator("article").first();
  await expect(card).toContainText("Progress unknown");
  await app.stop();
  await app.start();
  for (const value of [
    "Grow readership",
    "Active",
    "2030-03-04",
    "Readers",
    "people",
    "10",
    "30",
    "Priority 1",
  ])
    await expect(card).toContainText(value);
  await app.input("Check-in").fill("15");
  await app.click("Record");
  await expect(card).toContainText("25%");
  await expect(card).toContainText(new Date().toISOString().slice(0, 10));
});
test("L2-001#2 invalid fields are named", async ({ app, page }) => {
  await app.input("Priority").fill("6");
  await app.click("Save goal");
  for (const name of ["Title", "Priority", "Target"])
    await expect(page.getByRole("alert")).toContainText(name);
  await page.reload();
  await expect(page.getByText("No goals yet")).toBeVisible();
});
test("L2-002#3 decreasing metric", async ({ app, page }) => {
  await app.goal();
  await app.click("Edit");
  await app.input("Baseline").fill("200");
  await app.input("Target").fill("100");
  await app.input("Direction").selectOption("Decrease");
  await app.click("Save goal");
  await app.input("Check-in").fill("150");
  await app.click("Record");
  await expect(page.locator("article")).toContainText("50%");
});
test("L2-002#5 progress is never clipped to the target range", async ({
  app,
  page,
}) => {
  await app.goal();
  for (const [value, percent] of [
    ["5", "-25%"],
    ["40", "150%"],
  ]) {
    await app.input("Check-in").fill(value);
    await app.click("Record");
    await expect(page.locator("article")).toContainText("Progress " + percent);
  }
});
