// Traces to: L2-003, L2-004, L2-006
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { PlanPage } from "../pages/plan.page.mjs";

/** A goal with one milestone and feature, linked to a repository. */
async function roadmap(app) {
  const goalId = await app.addGoal();
  const where = { repository: "https://example.invalid/demo", ref: "main" };
  const milestone = await app.api("POST", "/milestones", { title: "Discovery", goalId, ...where });
  const feature = await app.api("POST", "/features", { title: "Find stories", milestoneId: milestone.id });
  return { goalId, milestoneId: milestone.id, featureId: feature.id, where };
}

const fact = (page, name) =>
  page.locator(".facts div").filter({ has: page.getByText(name, { exact: true }) }).locator("dd");

test("L2-003#2 L2-003#3 an idea becomes work with its history and every link reachable", async ({ app, page }) => {
  await roadmap(app);
  await app.open("/inbox");
  await app.input("Idea").fill("Add search");
  await app.click("Save idea");
  await app.click("Link to a goal: Add search");
  await app.input("Acceptance check").fill("Search finds a story");
  await app.click("Add to feature");
  await expect(page.getByText("Inbox is clear")).toBeVisible();
  const [item] = (await app.state()).items;
  await app.editItem(item.id, { repository: "https://example.invalid/demo", ref: "main" }, { approve: false });
  await app.open("/work/" + item.id);
  await expect(fact(page, "Goal")).toContainText("Grow readership");
  await expect(fact(page, "Milestone and feature")).toHaveText("Discovery, Find stories");
  await expect(fact(page, "Repository and ref")).toHaveText("https://example.invalid/demo at main");
  const history = page.getByRole("region", { name: "History" });
  await expect(history).toContainText("Captured in the inbox");
  await expect(history).toContainText("Linked from the inbox");
});

test("L2-003#4 removing a milestone asks first and keeps its work in the inbox", async ({ app, page }) => {
  const { featureId } = await roadmap(app);
  const id = await app.addItem({ title: "Keep me", featureId, approve: false });
  const plan = new PlanPage(app);
  await plan.open();
  await plan.milestones();
  await app.click("Remove Discovery");
  await expect(page.getByRole("dialog")).toContainText("1 work items move to the inbox. Nothing is deleted.");
  await app.click("Keep milestone");
  expect((await app.state()).milestones).toHaveLength(1);
  await expect(app.api("DELETE", `/milestones/${(await app.state()).milestones[0].id}`)).rejects.toThrow("Confirm");
  await app.click("Remove Discovery");
  await app.click("Remove milestone");
  await expect(page.getByRole("dialog")).toContainText("No milestone yet");
  expect((await app.state()).milestones).toHaveLength(0);
  await app.open("/inbox");
  await expect(page.getByRole("link", { name: "Keep me", exact: true })).toBeVisible();
  expect((await app.item(id)).ready).toBe(false);
});

test("L2-004#1 Ready is refused with each missing field named", async ({ app, page }) => {
  await app.addGoal();
  const id = await app.addItem({
    title: "Unfinished", ready: false, contribution: null, value: null, effort: null, checks: [], approve: false,
  });
  await app.open("/work/" + id);
  await app.click("Edit");
  await page.getByLabel(/^Ready:/).check();
  await app.click("Save changes");
  const dialog = page.getByRole("dialog");
  for (const missing of ["contribution", "value", "effort", "acceptance check"])
    await expect(dialog).toContainText(`Ready needs ${/^[aeio]/.test(missing) ? "an" : "a"} ${missing}.`);
  expect((await app.item(id)).ready).toBe(false);
});

test("L2-004#2 a Ready item is not approved until the owner approves it", async ({ app, page }) => {
  const goalId = await app.addGoal();
  const id = await app.addItem({ title: "Ready work", goalId, approve: false });
  await app.open("/work/" + id);
  await expect(fact(page, "Approval")).toHaveText("Not approved");
  await app.click("Review and approve");
  await expect(fact(page, "Approval")).toHaveText("Not approved");
  await app.click("Approve work");
  await expect(fact(page, "Approval")).toHaveText("Approved");
});

test("L2-004#3 changing anything approved removes the approval", async ({ app }) => {
  const goalId = await app.addGoal();
  const id = await app.addItem({
    title: "Approved work", goalId, repository: "https://example.invalid/demo", ref: "main",
  });
  for (const change of [
    { title: "Renamed" },
    { prompt: "New instructions" },
    { repository: "https://example.invalid/other" },
    { ref: "next" },
    { providers: ["claude"], estimates: [{ provider: "claude", amount: 10, unit: "requests" }] },
    { estimates: [{ provider: "claude", amount: 11, unit: "requests" }] },
    { timeLimitSeconds: 600 },
    { publish: true },
  ]) {
    await app.approve(id);
    expect((await app.item(id)).approved).toBe(true);
    await app.editItem(id, change, { approve: false });
    expect((await app.item(id)).approved, JSON.stringify(change)).toBe(false);
  }
});

test("L2-004#4 without an estimate the usage is unknown and nothing is sent", async ({ app, page }) => {
  const goalId = await app.addGoal();
  await app.addWindow();
  const id = await app.addItem({ title: "Unsized", goalId, estimates: [] });
  await app.open("/work/" + id);
  await expect(fact(page, "Estimate")).toHaveText("unknown");
  expect((await app.placement(id)).scheduled).toBe(false);
  await expect(app.dispatch(id)).rejects.toThrow(/eligib/);
  expect(app.jobs.size).toBe(0);
});

test("L2-006#1 horizon, date and goal views group the same items", async ({ app, page }) => {
  const goalId = await app.addGoal();
  await app.addItem({ title: "Dated", goalId, due: "2030-01-02", horizon: "Now", approve: false });
  await app.api("POST", "/ideas", { title: "Loose idea" });
  const plan = new PlanPage(app);
  await plan.open();
  const everything = async () => {
    for (const title of ["Dated", "Loose idea"])
      await expect(page.getByRole("link", { name: title, exact: true })).toHaveCount(1);
  };
  await expect(plan.column("Now")).toContainText("Dated");
  await expect(plan.column("Later")).toContainText("Loose idea");
  await everything();
  await app.click("By date");
  await expect(plan.column("2 Jan 2030")).toContainText("Dated");
  await expect(plan.column("Undated")).toContainText("Loose idea");
  await everything();
  await app.click("By goal");
  await expect(plan.column("Grow readership")).toContainText("Dated");
  await expect(plan.column("No goal")).toContainText("Loose idea");
  await everything();
});

test("L2-006#2 filters show matching work, list themselves and clear at once", async ({ app, page }) => {
  const goalId = await app.addGoal();
  await app.addItem({ title: "Codex approved", goalId });
  await app.addItem({ title: "Claude draft", goalId, provider: "claude", ready: false, approve: false });
  await app.api("POST", "/ideas", { title: "Loose idea" });
  const plan = new PlanPage(app);
  await plan.open();
  const links = page.getByRole("main").getByRole("listitem").getByRole("link");
  for (const [field, value, shown, label] of [
    ["Goal", goalId, ["Codex approved", "Claude draft"], "Goal: Grow readership"],
    ["Provider", "claude", ["Claude draft"], "Provider: claude"],
    ["Readiness", "Draft", ["Claude draft", "Loose idea"], "Readiness: Draft"],
    ["Approval", "Approved", ["Codex approved"], "Approval: Approved"],
  ]) {
    await app.click("Filter");
    await app.input(field).selectOption(value);
    await app.click("Apply filters");
    await expect(links).toHaveText(shown);
    await expect(page.getByRole("group", { name: "Active filters" })).toContainText(label);
    await app.click("Clear filters");
    await expect(links).toHaveCount(3);
    await expect(page.getByRole("group", { name: "Active filters" })).toHaveCount(0);
  }
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 360, height: 740 } });
  test("L2-006#4 the list shows title, goal, state and next step in one compact row", async ({ app, page }) => {
    const goalId = await app.addGoal();
    await app.addItem({ title: "Write the parser regression tests", goalId, approve: false });
    const plan = new PlanPage(app);
    await plan.open();
    await expect(page.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    const row = page.getByRole("main").getByRole("listitem").filter({ hasText: "parser" });
    for (const text of ["Write the parser regression tests", "Grow readership", "Not approved", "Approve it"])
      await expect(row).toContainText(text);
    expect((await row.boundingBox()).height).toBeLessThanOrEqual(150);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});
