// Traces to: L2-021, L2-070, L2-071
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
import { GoalsPage } from "../pages/goals.page.mjs";
import { NextPage } from "../pages/next.page.mjs";
import { SendPage } from "../pages/send.page.mjs";
import { WhatIfPage } from "../pages/what-if.page.mjs";

/** The twelve-request fixture: two overlapping windows and three approved items. */
async function setup(app, weekly = 40) {
  const goal = await app.addGoal();
  const short = await app.addWindow();
  const long = await app.addWindow({ label: "weekly", remaining: weekly, reset: "2031-01-05T00:00:00Z" });
  const item = (title, estimate) =>
    app.addItem({
      title,
      estimate,
      goalId: estimate === 1 ? null : goal,
      value: estimate === 1 ? 5 : 4,
    });
  const unrelated = await item("Unrelated", 1);
  const large = await item("Too large", 11);
  const regression = await item("Regression", 10);
  return { goal, short, long, unrelated, large, regression };
}

const balance = async (app, id) => (await app.window(id)).balance;
const estimate = (amount) => ({ estimates: [{ provider: "codex", amount, unit: "requests" }] });

test("L2-021#1 L2-021#4 weekly and unknown windows block", async ({ app }) => {
  const { short, long, regression } = await setup(app, 10);
  expect((await app.placement(regression)).reason).toContain("8. weekly");
  await app.observe(long, null);
  expect((await balance(app, short)).remaining).toBe(12);
  expect(await app.scheduled()).toEqual([]);
});

test("L2-070#2 L2-070#3 L2-070#4 L2-002#4 L2-071#6 L2-071#8 one fixture job after restart, evidence then metric", async ({
  app,
  page,
}) => {
  const { short, long, regression } = await setup(app);
  expect(await app.scheduled()).toEqual(["Regression"]);
  const send = new SendPage(app);
  await send.open(regression);
  await send.confirm();
  await expect(send.sent()).toContainText("Running");
  await expect(send.sent()).toContainText("10 requests are held");
  const [{ id }] = (await app.state()).dispatches;
  await app.stop();
  await app.start();
  await app.api("POST", `/dispatch/${id}/confirm`, {});
  const running = await app.state();
  expect(app.jobs.size).toBe(1);
  expect(running.dispatches).toHaveLength(1);
  expect(await app.scheduled()).toEqual([]);
  await app.finish(id);
  await app.api("POST", `/dispatch/${id}/refresh`, {});
  expect([(await balance(app, short)).remaining, (await balance(app, long)).remaining]).toEqual([2, 30]);
  await app.open("/work/" + regression);
  await app.input("Tests pass").check();
  await app.click("Accept and close");
  await expect(page.getByRole("region", { name: "Regression" })).toContainText("Closed");
  const goals = new GoalsPage(app);
  await goals.show("Grow readership");
  await expect(goals.fact("Progress")).toHaveText("unknown");
  await goals.record("Readers", "15");
  await expect(goals.fact("Progress")).toContainText("25%");
});

test("L2-071#7 outage after receipt, retry at same simulated time", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { regression } = await setup(app);
  app.outage = true;
  const first = await app.dispatch(regression);
  expect(first.status).toBe("pending");
  app.outage = false;
  const second = await app.api("POST", `/dispatch/${first.id}/refresh`, {});
  expect(second.status).toBe("running");
  expect(app.jobs.size).toBe(1);
});

test("L2-068#4 fixture cannot send sample data", async ({ app }) => {
  await app.api("POST", "/sample", {});
  await expect(app.dispatch("sample-regression")).rejects.toThrow("Sample dispatch disabled");
  expect(app.jobs.size).toBe(0);
});

// Traces to: L2-009, L2-021
test("L2-009#1 L2-009#2 L2-009#3 L2-009#4 L2-021#3 override respects shared limits", async ({ app, page }) => {
  const { goal, large, regression } = await setup(app);
  await app.editItem(regression, estimate(6));
  const smaller = await app.addItem({ title: "Smaller", goalId: goal, value: 2, estimate: 6 });
  expect(await app.scheduled()).toEqual(["Regression"]);
  const first = async () => (await app.state()).plan.placements[0].itemId;
  await app.prefer(smaller, "pin");
  expect(await first()).toBe(smaller);
  await app.open("/");
  await expect(page.getByText("Your choice", { exact: true })).toBeVisible();
  await app.prefer(smaller, "decline");
  expect(await first()).toBe(regression);
  await app.prefer(smaller, "restore");
  expect((await app.placement(smaller)).reason).not.toContain("Declined");
  await app.prefer(smaller, "defer", "2030-01-01T00:00:00Z");
  expect((await app.placement(smaller)).reason).toContain("Deferred");
  await app.at("2030-01-02T00:00:00Z");
  expect((await app.placement(smaller)).reason).not.toContain("Deferred");
  await app.prefer(large, "pin");
  expect((await app.placement(large)).reason).toContain("8. short");
});

// Traces to: L2-016, L2-071
test("L2-016#3 L2-071#4 reset during execution and duplicate settlement", async ({ app }) => {
  await app.at("2027-01-01T01:00:00Z");
  const { short, long, large, regression } = await setup(app);
  await app.editWindow(short, { allowance: 20, renewHours: 5, reset: "2027-01-01T05:00:00Z", remaining: 12 });
  const sent = await app.dispatch(regression);
  await app.at("2027-01-01T06:00:00Z");
  expect((await balance(app, short)).available).toBe(8);
  await app.finish(sent.id);
  await app.api("POST", `/dispatch/${sent.id}/refresh`, {});
  expect((await balance(app, short)).available).toBe(18);
  const state = await app.state();
  const closed = (await app.window(short)).periods[0];
  expect(Date.parse(closed.end)).toBe(Date.parse("2027-01-01T05:00:00Z"));
  expect(state.usage.filter((u) => u.windowId === short)).toEqual([
    expect.objectContaining({ amount: 10, periodStart: closed.start }),
  ]);
  expect((await balance(app, long)).remaining).toBe(30);
  await app.prefer(large, "pin");
  app.finished = false;
  const second = await app.dispatch(large);
  await app.finish(second.id);
  expect((await balance(app, short)).remaining).toBe(9);
});

// Traces to: L2-007, L2-008, L2-025
test("L2-007#3 explain the next action from empty through approval", async ({ app }) => {
  const next = new NextPage(app);
  await next.open();
  await expect(next.main()).toContainText("Start with one goal");
  const { short } = await setup(app);
  await next.open();
  await expect(next.main()).toContainText("Why now:");
  await expect(next.main()).toContainText("priority 1");
  await expect(next.main()).toContainText("Allocation resets");
  await app.observe(short, null);
  await next.open();
  await expect(next.title("Update your capacity")).toBeVisible();
  await expect(next.main()).toContainText("unknown");
});

// Traces to: L2-021, L2-022, L2-023, L2-019
test("L2-021#5 L2-023#1 L2-023#2 L2-023#3 L2-019#2 L2-022#1 exact fit with zero reserve and stable order", async ({
  app,
}) => {
  const { goal, short, regression } = await setup(app);
  await app.editWindow(short, { reserve: 0, remaining: 10 });
  const unused = async () =>
    (await app.state()).plan.forecasts.find((f) => f.windowId === short).projectedUnused;
  await app.editItem(regression, { title: "Test", value: 5, ...estimate(7) });
  expect(await unused()).toBe(3);
  expect((await app.state()).plan.placements).toHaveLength(3);
  await app.addItem({ title: "Review", goalId: goal, value: 3, estimate: 5 });
  await app.addItem({ title: "Docs", goalId: goal, value: 2, estimate: 3 });
  const plan = (await app.state()).plan.placements;
  expect(await app.scheduled()).toEqual(["Test", "Docs"]);
  expect(plan.find((p) => p.title === "Review").reason).toContain("8. short");
  expect(await unused()).toBe(0);
  await app.stop();
  await app.start();
  expect((await app.state()).plan.placements).toEqual(plan);
});

// Traces to: L2-030, L2-031
test("L2-030#1 L2-030#4 L2-031#1 L2-031#2 L2-031#3 exact bytes and manual confirmation", async ({ app }) => {
  const { short, regression } = await setup(app);
  const send = new SendPage(app);
  await send.open(regression);
  await expect(send.request()).toContainText("127.0.0.1");
  for (const window of ["weekly", "short"]) await expect(send.holds()).toContainText(window);
  await expect(send.holds()).toContainText("10 of");
  await send.cancel();
  await expect.poll(async () => (await app.state()).dispatches.length).toBe(0);
  expect(app.jobs.size).toBe(0);
  expect((await balance(app, short)).held).toBe(0);
  await send.open(regression);
  const bytes = await send.body().textContent();
  expect(JSON.parse(bytes)).toMatchObject({
    localOnly: true,
    pushBranch: false,
    maxAttempts: 1,
    timeLimitSeconds: 1800,
  });
  await send.confirm();
  await expect(send.sent()).toContainText("Running");
  expect([...app.jobs.values()]).toEqual([bytes]);
});

// Traces to: L2-024
test("L2-024#1 compare reserve without saving", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  await setup(app);
  const before = await app.state();
  const plan = new WhatIfPage(app);
  await plan.open();
  await app.input("Window").selectOption({ label: "OpenAI Codex, Test, short" });
  await app.input("Reserve").fill("4");
  await app.click("Simulate");
  await expect(plan.row("Regression")).toContainText("Scheduled");
  await expect(plan.row("Regression", plan.simulated())).toContainText("8. short");
  const after = await app.state();
  expect(after.revision).toBe(before.revision);
  expect(after.windows).toEqual(before.windows);
  expect(app.jobs.size).toBe(0);
});

// Traces to: L2-005, L2-071
test("L2-005#3 L2-071#5 block dependent work until evidence is accepted", async ({ app }) => {
  const { goal, regression } = await setup(app);
  const review = await app.addItem({ title: "Review", goalId: goal, estimate: 1, dependencies: [regression] });
  const plan = new WhatIfPage(app);
  await plan.open();
  await expect(plan.row("Review")).toContainText("2. Waiting for Regression");
  await expect(plan.row("Too large")).toContainText("8. short");
  const sent = await app.dispatch(regression);
  await app.finish(sent.id);
  expect((await app.placement(review)).reason).toContain("Waiting for Regression");
});

test("L2-071#3 unknown blocks automatic and manual fixture dispatch (CT-15)", async ({ app }) => {
  const { short, regression } = await setup(app);
  await app.observe(short, null);
  await expect(app.dispatch(regression)).rejects.toThrow(/eligib/);
  expect(app.jobs.size).toBe(0);
});

test("L2-071#2 overlapping limits hold for all four profiles", async ({ app, page }) => {
  const { goal } = await setup(app);
  for (const provider of ["claude", "agy", "copilot"]) {
    await app.addWindow({ provider });
    await app.addWindow({ provider, label: "weekly", remaining: 10, reset: "2031-01-05T00:00:00Z" });
    const id = await app.addItem({ title: provider, provider, goalId: goal });
    expect((await app.placement(id)).reason).toContain("8. weekly");
  }
  await app.open("/capacity");
  for (const [provider, reports] of [
    ["Claude Code", "tokens, turns and an estimated cost"],
    ["OpenAI Codex", "tokens and turns"],
    ["Google Antigravity", "no tokens, turns or cost"],
    ["GitHub Copilot", "no tokens, turns or cost"],
  ])
    await expect(page.getByRole("region", { name: provider })).toContainText(reports);
  expect(await app.scheduled()).toHaveLength(1);
});

// Traces to: L2-037
test("L2-037#1 L2-037#3 accepted job ID and queued state follow the submit contract (CT-01)", async ({ app }) => {
  app.contract = true;
  const { short, regression } = await setup(app);
  const response = await app.dispatch(regression);
  const [key, body] = [...app.jobs.entries()][0];
  expect(response.jobId, "Submit must retain jobId").toBe(app.records.get(key).jobId);
  expect(response.status).toBe("queued");
  expect((await balance(app, short)).held).toBe(10);
  expect(app.receivedAuth).toBe("Bearer " + app.token);
  expect(key).toMatch(/^[A-Za-z0-9._:-]{1,128}$/);
  expect(JSON.parse(body)).toMatchObject({
    title: expect.stringContaining(response.id),
    prompt: expect.stringContaining(response.id),
    requiredCapabilities: ["agent:codex"],
    localOnly: true,
    maxAttempts: 1,
    timeLimitSeconds: 1800,
  });
});

// Traces to: L2-036
test("L2-036#1 client identity check uses the configured local connection without submitting", async ({
  app,
  page,
}) => {
  await app.open("/settings");
  await app.click("Test connection");
  await expect(page.getByText("Connected as client “Local fixture”.")).toBeVisible();
  expect(app.jobs.size).toBe(0);
  expect(JSON.stringify(await app.state())).not.toContain(app.token);
});

// Traces to: L2-035, L2-040
test("L2-040#6 L2-035#4 inspect a local result before accepting, with separate metric", async ({ app, page }) => {
  const { regression } = await setup(app);
  const send = new SendPage(app);
  await send.open(regression);
  await send.confirm();
  await send.sent().getByRole("link", { name: "Follow the job" }).click();
  await expect(page.getByRole("button", { name: "Read now" })).toBeVisible();
  app.finished = true;
  await app.click("Read now");
  await expect(page.getByText("Checks passed <b>locally</b>")).toBeVisible();
  const goals = new GoalsPage(app);
  await expect(goals.fact("Actual agent")).toHaveText("codex");
  await expect(page.getByRole("main")).toContainText("Awaiting review");
  await app.open("/work/" + regression);
  await app.input("Tests pass").check();
  await app.click("Accept and close");
  await expect(page.getByRole("region", { name: "Regression" })).toContainText("Closed");
  await goals.show("Grow readership");
  await expect(goals.fact("Progress")).toHaveText("unknown");
  await expect(page.getByRole("button", { name: "Record check-in" })).toBeVisible();
});

test("L2-037#2 refuse oversized dispatch previews before any reservation", async ({ app }) => {
  const { short, regression } = await setup(app);
  for (const change of [
    { title: "a".repeat(190) },
    { title: "Regression", prompt: "a".repeat(65536) },
    { prompt: "é".repeat(30000) },
  ]) {
    await app.editItem(regression, change);
    await expect(app.preview(regression), "Oversized preview").rejects.toThrow();
    expect((await app.placement(regression)).reason).toContain("Tutti limits");
    expect((await app.state()).dispatches).toHaveLength(0);
    expect((await balance(app, short)).held).toBe(0);
    expect(app.jobs.size).toBe(0);
  }
});
