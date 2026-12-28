// Traces to: L2-003, L2-004, L2-005, L2-006, L2-026, L2-028
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
import { PlanPage } from "../pages/plan.page.mjs";
import { ReviewPage } from "../pages/review.page.mjs";

test("L2-003#1 L2-003#2 L2-003#3 link a captured idea with project and milestone", async ({ app }) => {
  const goalId = await app.addGoal();
  const { id } = await app.api("POST", "/ideas", { title: "Add search" });
  expect((await app.placement(id)).reason).toContain("1. No active goal");
  const where = { project: "Magazine", repository: "https://example.invalid/demo", ref: "main" };
  const milestone = await app.api("POST", "/milestones", { title: "Discovery", goalId, ...where });
  const feature = await app.api("POST", "/features", { title: "Find stories", milestoneId: milestone.id });
  await app.editItem(id, { featureId: feature.id, ...where }, { approve: false });
  const plan = new PlanPage(app);
  await plan.open();
  const roadmap = await plan.milestones();
  for (const value of [
    "Discovery",
    "Find stories",
    "Magazine",
    "https://example.invalid/demo",
    "main",
    "Grow readership",
  ])
    await expect(roadmap).toContainText(value);
});

test("L2-005#1 L2-005#2 cycle rejected and named", async ({ app }) => {
  const create = (title, dependencies = []) => app.addItem({ title, dependencies, approve: false, ready: false });
  const c = await create("C");
  const b = await create("B", [c]);
  const a = await create("A", [b]);
  const depend = (id, on) => app.editItem(id, { dependencies: [on] }, { approve: false });
  await expect(depend(c, a)).rejects.toThrow("C → A → B → C");
  await expect(depend(c, c)).rejects.toThrow("C → C");
});

test("L2-006#3 roadmap order persists", async ({ app, page }) => {
  await app.api("POST", "/ideas", { title: "First idea" });
  await app.api("POST", "/ideas", { title: "Second idea" });
  const plan = new PlanPage(app);
  await plan.open();
  await app.click("Move Second idea up");
  const rows = plan.rows("Later");
  await expect(rows.first()).toContainText("Second idea");
  await page.reload();
  await expect(rows.first()).toContainText("Second idea");
});

test("L2-026#2 L2-028#1 usable capacity and empty alignment", async ({ app }) => {
  await app.addWindow({ provider: "claude", account: "Demo", label: "weekly", remaining: 20, allowance: 50, reserve: 10 });
  await app.addGoal();
  const review = new ReviewPage(app);
  await review.open();
  await expect(review.region("Alignment")).toContainText("No accepted work");
  const efficiency = review.region("Capacity efficiency, by window");
  await expect(efficiency).toContainText("75%");
  await expect(efficiency).toContainText("10 requests unused");
});
