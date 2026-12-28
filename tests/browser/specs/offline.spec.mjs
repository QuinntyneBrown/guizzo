// Traces to: L2-057, L2-058
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
import { GoalsPage } from "../pages/goals.page.mjs";

test("L2-057#1 retry after outage without losing a goal draft", async ({ app, page }) => {
  const goals = new GoalsPage(app);
  await goals.open();
  await page.route("**/api/goals", (route) => route.abort(), { times: 1 });
  await goals.create();
  await expect(page.getByRole("button", { name: "Retry save" })).toBeVisible();
  await expect(app.input("Title")).toHaveValue("Grow readership");
  await app.click("Retry save");
  await expect(goals.card("Grow readership")).toHaveCount(1);
  expect((await app.state()).goals).toHaveLength(1);
});

test("L2-058#1 stale goal edits stay visible beside the newer goal", async ({ app }) => {
  const goals = new GoalsPage(app);
  const id = await app.addGoal();
  await goals.show("Grow readership");
  await app.click("Edit");
  await app.input("Title").fill("My draft");
  const [goal] = (await app.state()).goals;
  const { title, priority, date, metric, unit, direction, baseline, target, version } = goal;
  await app.api("PUT", `/goals/${id}`, {
    title: "Newer title", priority, date, metric, unit, direction, baseline, target, version,
  });
  await app.click("Save goal");
  await expect(goals.dialog().getByRole("alert").first()).toContainText("Newer title");
  await expect(app.input("Title")).toHaveValue("My draft");
  expect((await app.state()).goals[0].title).toBe("Newer title");
});
