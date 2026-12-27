// Traces to: L2-003, L2-004, L2-005, L2-006, L2-026, L2-028
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
const draft = (title) => ({
  title,
  goal: "",
  window: "",
  dependency: "",
  acceptance: "",
});
test("L2-003#1 L2-003#2 L2-003#3 link a captured idea with project and milestone", async ({
  app,
  page,
}) => {
  await app.goal();
  await expect(page.locator("article")).toBeVisible();
  const s = await app.write("items", draft("Add search"));
  expect(s.plan[0].reason).toContain("1. No active goal");
  await app.write("items", {
    ...s.plan[0].item,
    goal: s.goals[0].id,
    milestone: "Discovery",
    feature: "Find stories",
    project: "Magazine",
    repository: "https://example.invalid/demo",
    ref: "main",
  });
  await page.reload();
  await app.click("Roadmap");
  for (const value of [
    "Discovery",
    "Find stories",
    "Magazine",
    "https://example.invalid/demo",
    "main",
    "Grow readership",
  ])
    await expect(page.getByRole("region", { name: "Roadmap" })).toContainText(
      value,
    );
});
test("L2-005#1 L2-005#2 cycle rejected and named", async ({ app }) => {
  const create = async (title, dependency = "") =>
    (await app.write("items", { ...draft(title), dependency })).plan.find(
      (d) => d.item.title === title,
    ).item;
  const c = await create("C"),
    b = await create("B", c.id),
    a = await create("A", b.id);
  await expect(app.write("items", { ...c, dependency: a.id })).rejects.toThrow(
    "C → A → B → C",
  );
  await expect(app.write("items", { ...c, dependency: c.id })).rejects.toThrow(
    "C → C",
  );
});
test("L2-006#3 roadmap order persists", async ({ app, page }) => {
  await app.write("items", draft("First idea"));
  await app.write("items", draft("Second idea"));
  await page.reload();
  await app.click("Roadmap");
  await app.click("Move up Second idea");
  const rows = page
    .getByRole("region", { name: "Roadmap" })
    .getByRole("listitem");
  await expect(rows.first()).toContainText("Second idea");
  await page.reload();
  await app.click("Roadmap");
  await expect(rows.first()).toContainText("Second idea");
});
test("L2-026#2 L2-028#1 usable capacity and empty alignment", async ({
  app,
  page,
}) => {
  await app.write("windows", {
    provider: "claude",
    account: "Demo",
    label: "weekly",
    remaining: 20,
    allowance: 50,
    reserve: 10,
    reset: "2031-01-01T00:00:00Z",
    signedIn: true,
  });
  await page.reload();
  await app.click("Review week");
  await expect(page.getByText(/Alignment · no accepted work/)).toBeVisible();
  await expect(
    page.getByText(/Efficiency · 75% · 10 requests unused/),
  ).toBeVisible();
});
