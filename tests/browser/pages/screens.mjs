// Every screen and dialog of Guizzo, over one populated workspace.
import { expect } from "@playwright/test";
import { start } from "./start.mjs";

export async function populate(app) {
  const { goalId, windowId, add, send } = await start(app, { allowance: 100 });
  const milestone = await app.api("POST", "/milestones", { title: "Discovery", goalId });
  await app.api("POST", "/features", { title: "Search", milestoneId: milestone.id });
  await app.api("POST", `/goals/${goalId}/check-ins`, { value: 12, note: "", measured: "" });
  await app.addWindow({ provider: "claude", account: "Demo", label: "weekly", remaining: null });
  const done = await send("Finished work awaiting review");
  await app.finish(done.id);
  app.finished = false;
  const running = await send("Running work with a long title that has to wrap on a narrow phone screen");
  const ready = await add("Ready to send", { value: 5 });
  await add("Second in line");
  const draft = await add("Needs approval", { approve: false });
  await app.api("POST", "/ideas", { title: "An idea" });
  return { goalId, windowId, done, running, ready, draft };
}

export const screens = (seed) => [
  "/", "/plan", "/capacity", "/jobs", "/jobs?id=" + seed.running.id, "/goals", "/goals/" + seed.goalId, "/inbox",
  "/what-if", "/queue", "/assist", "/review", "/settings", "/welcome", "/work/" + seed.done.itemId,
  "/work/" + seed.draft, "/send/" + seed.ready, "/sign-in",
];

/** Each dialog as the screen it opens on and the button that opens it. */
export const dialogs = (seed) => [
  ["/", "Pin something else"], ["/", "Defer"], ["/", "Decline"],
  ["/capacity", "Add window"], ["/capacity", "Calibrations"], ["/capacity", "History for Test short"],
  ["/goals", "New goal"], ["/goals/" + seed.goalId, "Edit"], ["/goals/" + seed.goalId, "Record check-in"],
  ["/goals/" + seed.goalId, "Archive"],
  ["/plan", "Filter"], ["/plan", "Manage milestones"], ["/plan", "Add work"],
  ["/inbox", "Link to a goal: An idea"],
  ["/work/" + seed.draft, "Edit"], ["/work/" + seed.draft, "Review and approve"],
  ["/jobs", "Stop dispatch"], ["/jobs?id=" + seed.running.id, "Cancel job"], ["/jobs?id=" + seed.running.id, "History"],
  ["/queue", "Turn on queue"],
  ["/review", "Commit next week"], ["/review", "What the measures mean"],
  ["/settings", "Replace token"],
];

export async function show(app, path) {
  await app.open(path);
  await expect(app.page.getByRole("heading", { level: 1 }), path).toBeVisible();
  await expect(app.page.getByRole("main").getByText(/^(Loading|Preparing|Asking|Checking)/), path).toHaveCount(0);
}

export async function openDialog(app, path, name) {
  await show(app, path);
  const trigger = app.page.getByRole("button", { name, exact: true }).first();
  await trigger.click();
  await expect(app.page.getByRole("dialog"), `${path} ${name}`).toBeVisible();
  return trigger;
}
