// Traces to: L2-057, L2-058
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
test("L2-057#1 retry after outage without losing a goal draft", async ({
  app,
  page,
}) => {
  await page.route("**/api/goals/*", (route) => route.abort(), { times: 1 });
  await app.goal();
  await expect(page.getByRole("button", { name: "Retry save" })).toBeVisible();
  await expect(app.input("Goal title")).toHaveValue("Grow readership");
  await app.click("Retry save");
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Grow readership");
});
test("L2-058#1 stale goal edits stay visible beside the newer goal", async ({
  app,
  page,
}) => {
  await app.goal();
  await app.click("Edit");
  await app.input("Goal title").fill("My draft");
  const s = await app.read();
  await app.write("goals", { ...s.goals[0], title: "Newer title" });
  await app.click("Save goal");
  await expect(page.getByRole("alert")).toContainText("Newer title");
  await expect(app.input("Goal title")).toHaveValue("My draft");
  expect((await app.read()).goals[0].title).toBe("Newer title");
});
