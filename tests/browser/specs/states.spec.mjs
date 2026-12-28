// Traces to: L2-057, L2-058
import { expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { test } from "../pages/guizzo.mjs";
import { GoalsPage } from "../pages/goals.page.mjs";
import { SendPage } from "../pages/send.page.mjs";

const views = [
  ["/", "your next action"],
  ["/goals", "your goals"],
  ["/plan", "the plan"],
  ["/inbox", "your inbox"],
  ["/capacity", "your allowances"],
  ["/jobs", "jobs"],
];

test("L2-057#1 an unreachable API is said plainly on load and save, keeping the text", async ({ app, page }) => {
  for (const [path, what] of views) {
    await app.open(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.route("**/api/workspace", (route) => route.abort());
    const unreachable = page.getByRole("alert").filter({ hasText: "can’t be reached" });
    await expect(unreachable).toContainText(`so ${what} didn’t load`);
    await page.unroute("**/api/workspace");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(unreachable).toHaveCount(0);
  }
  await app.open("/inbox");
  await app.input("Idea").fill("Offline thought");
  await page.route("**/api/ideas", (route) => route.abort(), { times: 1 });
  await app.click("Save idea");
  await expect(page.getByRole("alert").filter({ hasText: "can’t be reached" })).toBeVisible();
  await expect(app.input("Idea")).toHaveValue("Offline thought");
  await app.click("Retry save");
  await expect(app.input("Idea")).toHaveValue("");
  expect((await app.state()).items.map((i) => i.title)).toEqual(["Offline thought"]);
});

test("L2-057#2 planning works without Tutti and dispatch shows the outage and last contact", async ({
  app,
  page,
}) => {
  const goalId = await app.addGoal();
  await app.addWindow({ remaining: 20 });
  const first = await app.addItem({ title: "Send me", goalId });
  await app.api("POST", "/connection/test", {});
  app.outage = true;
  const send = new SendPage(app);
  await send.open(first);
  await send.confirm();
  await expect(send.sent()).toContainText("Tutti hasn’t answered");
  await expect(send.sent()).toContainText(/Last contact \w{3} \d/);
  await app.addItem({ title: "Plan me", goalId, estimate: 1 });
  expect(await app.scheduled()).toEqual(["Plan me"]);
  await app.open("/");
  await expect(page.getByRole("main")).toContainText("Tutti hasn’t answered since");
  await expect(page.getByRole("main")).toContainText("Planning still works");
  await expect(page.getByRole("heading", { name: "Plan me" })).toBeVisible();
  await app.open("/jobs?id=" + (await app.state()).dispatches[0].id);
  await expect(page.getByRole("main")).toContainText("Last contact");
  await expect(page.getByRole("main")).toContainText("may still be running");
});

test("L2-057#3 every empty view explains itself and offers a first action", async ({ app, page }) => {
  const main = page.getByRole("main");
  for (const [path, text, role, action] of [
    ["/", "Start with one goal", "link", "Create a goal"],
    ["/goals", "No goals yet", "button", "Create a goal"],
    ["/plan", "Nothing planned yet", "link", "Capture an idea"],
    ["/inbox", "Inbox is clear", "button", "Save idea"],
    ["/capacity", "No allowances yet", "button", "Add a window"],
    ["/jobs", "Nothing sent yet", "link", "See the next action"],
    ["/queue", "No workflows allowed", "button", "Turn on queue"],
    ["/review", "Nothing to review yet", "link", "Set a goal"],
    ["/what-if", "Nothing to simulate yet", "link", "Go to the plan"],
  ]) {
    await app.open(path);
    await expect(main, path).toContainText(text);
    await expect(main.getByRole(role, { name: action, exact: true }), path).toBeVisible();
  }
});

test("L2-057#4 an unexpected error gives a reference and no internals", async ({ app, page }) => {
  const db = new DatabaseSync(app.db);
  db.exec("CREATE TRIGGER broken BEFORE INSERT ON Goals BEGIN SELECT RAISE(ABORT, 'internal detail'); END");
  db.close();
  const goals = new GoalsPage(app);
  await goals.open();
  await goals.create();
  const alert = goals.dialog().getByRole("alert").filter({ hasText: "Could not complete the request" });
  await expect(alert).toContainText(/Reference \S+/);
  await expect(app.input("Title")).toHaveValue("Grow readership");
  await expect(page.locator("body")).not.toContainText(/internal detail|Exception|SQLite| at \w+\./);
});

test("L2-057#5 a slow request shows progress and cannot be sent twice", async ({ app, page }) => {
  const slow = async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  };
  await page.route("**/api/workspace", slow, { times: 1 });
  const goals = new GoalsPage(app);
  await goals.open();
  await expect(page.getByRole("status").filter({ hasText: "Loading" })).toHaveCount(1);
  await expect(page.getByText("No goals yet")).toBeVisible();
  await page.route("**/api/goals", slow);
  await goals.create();
  const saving = page.getByRole("button", { name: "Saving…" });
  await expect(saving).toBeDisabled();
  await saving.click({ force: true });
  await expect(goals.card("Grow readership")).toHaveCount(1);
  expect((await app.state()).goals).toHaveLength(1);
});

test("L2-058#1 a second tab cannot silently overwrite newer work", async ({ app, context }) => {
  const id = await app.addItem({ title: "Original", approve: false });
  await app.open("/work/" + id);
  await app.click("Edit");
  await app.input("Title").fill("My draft");
  const other = await context.newPage();
  await other.goto(app.url + "/work/" + id);
  await other.getByRole("button", { name: "Edit", exact: true }).click();
  await other.getByLabel("Title", { exact: true }).fill("Newer title");
  await other.getByRole("button", { name: "Save changes" }).click();
  await expect.poll(async () => (await app.item(id)).title).toBe("Newer title");
  await app.click("Save changes");
  const dialog = app.page.getByRole("dialog");
  await expect(dialog).toContainText("Newer title");
  await expect(app.input("Title")).toHaveValue("My draft");
  expect((await app.item(id)).title).toBe("Newer title");
});
