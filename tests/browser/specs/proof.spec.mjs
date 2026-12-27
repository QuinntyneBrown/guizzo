// Traces to: L2-021, L2-070, L2-071
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
async function setup(app, weekly = 40) {
  await app.goal();
  await expect(app.page.locator("article")).toBeVisible();
  const goal = (await app.read()).goals[0].id;
  const w = {
    provider: "codex",
    account: "Test",
    label: "short",
    remaining: 12,
    reserve: 2,
    reset: "2031-01-01T00:00:00Z",
    signedIn: true,
  };
  const window = (await app.write("windows", w)).windows[0].id;
  await app.write("windows", {
    ...w,
    label: "weekly",
    remaining: weekly,
    reset: "2031-01-05T00:00:00Z",
  });
  for (const [title, estimate] of [
    ["Unrelated", 1],
    ["Too large", 11],
    ["Regression", 10],
  ]) {
    const item = {
      id: "",
      goal: estimate === 1 ? "" : goal,
      title,
      window,
      contribution: 3,
      value: estimate === 1 ? 5 : 4,
      estimate,
      effort: 2,
      ready: true,
      acceptance: "Tests pass",
      dependency: "",
    };
    const { plan } = await app.write("items", item);
    await app.write("items", {
      ...plan.find((d) => d.item.title === title).item,
      approved: true,
    });
  }
  await app.page.reload();
}
test("L2-021#1 L2-021#4 weekly and unknown windows block", async ({ app }) => {
  await setup(app, 10);
  const state = await app.read();
  expect(state.plan.find((d) => d.item.estimate === 10).reason).toContain(
    "8. weekly",
  );
  const updated = await app.write("windows", {
    ...state.windows[1],
    remaining: null,
  });
  expect(updated.plan.every((d) => d.reason !== "Scheduled")).toBe(true);
});
test("L2-070#2 L2-070#3 L2-070#4 L2-002#4 L2-071#6 L2-071#8 one fixture job after restart, evidence then metric", async ({
  app,
  page,
}) => {
  await setup(app);
  const state = await app.read();
  expect(
    state.plan.filter((d) => d.reason === "Scheduled").map((d) => d.item.title),
  ).toEqual(["Regression"]);
  const id = state.plan[0].item.id;
  await app.click("Confirm fixture dispatch");
  await expect(page.getByText("Running · 10 held")).toBeVisible();
  await app.stop();
  await app.start();
  await app.write("dispatch", { id });
  const running = await app.read();
  expect(app.jobs.size).toBe(1);
  expect(running.jobs).toHaveLength(1);
  expect(running.plan.some((d) => d.reason === "Scheduled")).toBe(false);
  await app.write("result", { id });
  const done = await app.write("result", { id });
  expect(done.windows.map((w) => w.remaining)).toEqual([2, 30]);
  await page.reload();
  await app.click("Accept evidence");
  await expect(page.getByText(/Regression · Closed/)).toBeVisible();
  await expect(page.locator("article")).toContainText("Progress unknown");
  await app.input("Check-in").fill("15");
  await app.click("Record");
  await expect(page.locator("article")).toContainText("25%");
});

test("L2-071#7 outage after receipt, retry at same simulated time", async ({
  app,
}) => {
  await app.stop();
  app.time = "2027-01-01T00:00:00Z";
  await app.start();
  await setup(app);
  const id = (await app.read()).plan[0].item.id;
  app.outage = true;
  expect((await app.write("dispatch", { id })).jobs[0].status).toBe("Pending");
  app.outage = false;
  expect((await app.write("dispatch", { id })).jobs[0].status).toBe("Running");
  expect(app.jobs.size).toBe(1);
});
test("L2-068#4 fixture cannot send sample data", async ({ app }) => {
  await app.write("sample", {});
  await expect(app.write("dispatch", { id: "Regression" })).rejects.toThrow(
    "Sample dispatch disabled",
  );
  expect(app.jobs.size).toBe(0);
});
// Traces to: L2-009, L2-021
test("L2-009#1 L2-009#2 L2-009#3 L2-009#4 L2-021#3 override respects shared limits", async ({
  app,
}) => {
  await setup(app);
  const state = await app.read();
  const original = state.plan[0].item;
  async function save(item) {
    const s = await app.write("items", item);
    const draft = s.plan.find((d) => d.item.title === item.title).item;
    return app.write("items", { ...draft, approved: true });
  }
  await save({ ...original, estimate: 6 });
  const pair = await save({
    ...original,
    estimate: 6,
    value: 2,
    id: "",
    title: "Smaller",
  });
  expect(
    pair.plan.filter((d) => d.reason === "Scheduled").map((d) => d.item.title),
  ).toEqual(["Regression"]);
  const id = pair.plan.find((d) => d.item.title === "Smaller").item.id;
  const act = (mode, until = null) =>
    app.write("override", { id, mode, until });
  expect((await act("pin")).plan[0].item.id).toBe(id);
  await app.page.reload();
  await expect(app.page.getByText("Owner choice")).toBeVisible();
  expect((await act("decline")).plan[0].item.id).toBe(original.id);
  expect(
    (await act("restore")).plan.find((d) => d.item.id === id).reason,
  ).not.toBe("Declined");
  expect(
    (await act("defer", "2030-01-01T00:00:00Z")).plan.find(
      (d) => d.item.id === id,
    ).reason,
  ).toContain("Deferred");
  await app.stop();
  app.time = "2030-01-02T00:00:00Z";
  await app.start();
  expect(
    (await app.read()).plan.find((d) => d.item.id === id).reason,
  ).not.toContain("Deferred");
  const big = pair.plan.find((d) => d.item.title === "Too large").item.id;
  const result = await app.write("override", { id: big, mode: "pin" });
  expect(result.plan.find((d) => d.item.id === big).reason).toContain(
    "8. short",
  );
});
