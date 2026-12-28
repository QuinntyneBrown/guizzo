// Traces to: L2-001, L2-021, L2-068, L2-070, L2-071
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { GoalsPage } from "../pages/goals.page.mjs";
import { WhatIfPage } from "../pages/what-if.page.mjs";

test("L2-070#1 L2-021#2 L2-071#1 L2-068#3 sample fits exactly ten", async ({ app, page }) => {
  await app.open("/welcome");
  await app.click("Explore with sample data");
  await expect(page.getByText("You’re looking at sample data", { exact: false })).toBeVisible();
  const plan = new WhatIfPage(app);
  await plan.open();
  await expect(plan.row("Regression")).toContainText("Scheduled");
  await expect(plan.row("Unrelated")).toContainText("1. No active goal");
  await expect(plan.row("Too large")).toContainText("8. short");
  await expect(plan.current().getByText(/Scheduled/)).toHaveCount(1);
  await app.open("/capacity");
  for (const profile of ["claude", "codex", "antigravity", "copilot", "weekly", "unknown"])
    await expect(page.getByRole("main").getByText(new RegExp(profile, "i")).first()).toBeVisible();
  await app.open("/settings");
  await expect(page.getByText("Sample data is loaded", { exact: false })).toBeVisible();
  await app.click("Remove sample data");
  await page.getByRole("dialog").getByRole("button", { name: "Remove sample data" }).click();
  await new GoalsPage(app).open();
  await expect(page.getByText("No goals yet")).toBeVisible();
});

test("L2-001#3 L2-001#4 pause, resume and archive", async ({ app, page }) => {
  await app.api("POST", "/sample", {});
  const goals = new GoalsPage(app);
  const plan = new WhatIfPage(app);
  for (const [action, result] of [
    ["Pause", "1. No active goal"],
    ["Resume", "Scheduled"],
    ["Archive", "1. No active goal"],
  ]) {
    await goals.show("Reliable checkout");
    await app.click(action);
    if (action === "Archive") await app.click("Archive goal");
    await expect(page.getByRole("status", { name: "Updates" })).not.toBeEmpty();
    await plan.open();
    await expect(plan.row("Regression")).toContainText(result);
  }
  await goals.open();
  const card = goals.card("Reliable checkout");
  await expect(card).toContainText("Archived");
  await expect(card).toContainText("Priority");
});
