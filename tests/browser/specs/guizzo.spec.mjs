// Traces to: L2-001, L2-002, L2-068
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { GoalsPage } from "../pages/goals.page.mjs";

test("L2-001#1 L2-002#1 L2-002#2 L2-068#2 empty start, persist, check in", async ({ app, page }) => {
  const goals = new GoalsPage(app);
  await goals.open();
  await expect(page.getByText("No goals yet")).toBeVisible();
  await goals.create();
  await goals.show("Grow readership");
  await expect(goals.fact("Progress")).toHaveText("unknown");
  await app.stop();
  await app.start();
  await goals.show("Grow readership");
  const card = goals.card("Grow readership");
  for (const value of ["Grow readership", "Active", "4 Mar 2030", "Readers", "people", "10", "30"])
    await expect(card).toContainText(value);
  await expect(goals.fact("Priority")).toContainText("1");
  await goals.record("Readers", "15");
  await expect(goals.fact("Progress")).toContainText("25%");
  const today = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date());
  await expect(goals.checkIns()).toContainText(today);
});

test("L2-001#2 invalid fields are named", async ({ app, page }) => {
  const goals = new GoalsPage(app);
  await goals.open();
  await app.click("New goal");
  await app.input("Priority, 1 is highest").fill("6");
  await app.click("Save goal");
  for (const name of ["Title", "Priority, 1 is highest", "Target"]) {
    await expect(app.input(name)).toHaveAttribute("aria-invalid", "true");
  }
  for (const name of ["title", "priority", "target"])
    await expect(goals.dialog().getByRole("alert")).toContainText(name, { ignoreCase: true });
  await page.reload();
  await expect(page.getByText("No goals yet")).toBeVisible();
});

test("L2-002#3 decreasing metric", async ({ app }) => {
  const goals = new GoalsPage(app);
  await goals.open();
  await goals.create();
  await goals.show("Grow readership");
  await app.click("Edit");
  await goals.fill({ Baseline: "200", Target: "100" });
  await app.input("Direction").selectOption("Decrease");
  await app.click("Save goal");
  await goals.record("Readers", "150");
  await expect(goals.fact("Progress")).toContainText("50%");
});

test("L2-002#5 progress is never clipped to the target range", async ({ app }) => {
  const goals = new GoalsPage(app);
  await goals.open();
  await goals.create();
  await goals.show("Grow readership");
  for (const [value, percent] of [
    ["5", "-25%"],
    ["40", "150%"],
  ]) {
    await goals.record("Readers", value);
    await expect(goals.fact("Progress")).toContainText(percent);
  }
});
