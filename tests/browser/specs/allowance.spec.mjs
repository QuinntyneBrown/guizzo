// Traces to: L2-011, L2-012, L2-013, L2-014, L2-015, L2-016, L2-017, L2-019, L2-059
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { CapacityPage } from "../pages/capacity.page.mjs";

const names = ["Claude Code", "OpenAI Codex", "Google Antigravity", "GitHub Copilot"];

test("L2-011#1 all four providers start as not set up", async ({ app }) => {
  const capacity = new CapacityPage(app);
  await capacity.open();
  for (const name of names) {
    await expect(capacity.provider(name)).toContainText("Not set up");
    await expect(capacity.provider(name)).toContainText("no balance");
  }
});

test("L2-011#2 L2-011#3 accounts are separate and only the confirmed one can receive work", async ({ app }) => {
  const goalId = await app.addGoal();
  const first = await app.addWindow({ account: "Home", remaining: 3 });
  const second = await app.addWindow({ account: "Work", remaining: 40 });
  await app.observe(second, 30);
  expect((await app.window(first)).observations).toHaveLength(1);
  expect((await app.window(second)).observations).toHaveLength(2);
  const id = await app.addItem({ title: "Parser", goalId });
  expect((await app.placement(id)).scheduled).toBe(false);
  const capacity = new CapacityPage(app);
  await capacity.open();
  await expect(capacity.window("Home", "short")).toContainText("3 requests remaining");
  await expect(capacity.window("Work", "short")).toContainText("30 requests remaining");
  await app.click("Change account for OpenAI Codex");
  await app.input("Signed-in codex account").selectOption({ label: "Work" });
  await app.click("Confirm account");
  await expect.poll(async () => (await app.placement(id)).scheduled).toBe(true);
});

test("L2-011#4 account forms ask for no secret and reach no provider", async ({ app, page }) => {
  const elsewhere = [];
  page.on("request", (r) => new URL(r.url()).origin === app.url || elsewhere.push(r.url()));
  const capacity = new CapacityPage(app);
  await capacity.open();
  await app.click("Add window");
  await expect(capacity.dialog()).toContainText("never asks for a password, key or token");
  await expect(capacity.dialog().locator("input[type=password]")).toHaveCount(0);
  await expect(capacity.dialog().getByLabel(/password|api key|token/i)).toHaveCount(0);
  expect(elsewhere).toEqual([]);
  expect(app.requests).toEqual([]);
});

test("L2-012#1 L2-012#2 windows stand alone, each in its own unit", async ({ app, page }) => {
  await app.addWindow({ label: "short", remaining: 12, reset: "2031-01-01T00:00:00Z" });
  await app.addWindow({ label: "weekly", unit: "tokens", remaining: 5000, reserve: 0, reset: "2031-02-05T00:00:00Z" });
  const capacity = new CapacityPage(app);
  await capacity.open();
  await expect(capacity.window("Test", "short")).toContainText("12 requests remaining");
  await expect(capacity.window("Test", "short")).toContainText("1 Jan");
  await expect(capacity.window("Test", "weekly")).toContainText("5000 tokens remaining");
  await expect(capacity.window("Test", "weekly")).toContainText("5 Feb");
  await expect(page.getByRole("main")).not.toContainText(/5012|Total/);
});

test("L2-012#3 impossible figures are refused with the field named", async ({ app }) => {
  const capacity = new CapacityPage(app);
  await capacity.open();
  await app.click("Add window");
  await app.input("Account or plan name").fill("Test");
  await app.input("Window label").fill("weekly");
  await app.input("Allowance").fill("150");
  await app.input("Unit").selectOption("percent");
  await app.input("Remaining now (leave empty if unknown)").fill("-1");
  await app.input("Reserve to keep back").fill("160");
  await app.input("Time zone").fill("Mars/Olympus");
  await app.click("Save window");
  for (const field of ["Allowance", "Reserve to keep back", "Time zone"])
    await expect(app.input(field)).toHaveAttribute("aria-invalid", "true");
  await expect(capacity.dialog()).toContainText("A percentage can't be above 100.");
  await expect(capacity.dialog()).toContainText("The reserve can't be above the allowance.");
  await expect(capacity.dialog()).toContainText("Unknown time zone.");
  await app.input("Allowance").fill("100");
  await app.input("Reserve to keep back").fill("10");
  await app.input("Time zone").fill("UTC");
  await app.click("Save window");
  await expect(app.input("Remaining now (leave empty if unknown)")).toHaveAttribute("aria-invalid", "true");
  await expect(capacity.dialog()).toContainText("The remaining amount can't be negative.");
  expect((await app.state()).windows).toHaveLength(0);
});

test("L2-012#4 a weekly reset keeps its local time across a clock change", async ({ app }) => {
  await app.at("2027-03-20T00:00:00Z");
  const id = await app.addWindow({
    zone: "Europe/London", renewHours: 168, allowance: 50, reset: "2027-03-25T09:00:00Z",
  });
  await app.at("2027-03-29T00:00:00Z");
  await expect.poll(async () => Date.parse((await app.window(id)).reset)).toBe(Date.parse("2027-04-01T08:00:00Z"));
});

test("L2-013#1 L2-013#2 figures carry source, age and confidence, and manual ones replace estimates", async ({
  app,
}) => {
  await app.at("2027-01-01T00:00:00Z");
  const id = await app.addWindow({ renewHours: 5, allowance: 20, reset: "2027-01-01T05:00:00Z" });
  await app.at("2027-01-01T07:00:00Z");
  const capacity = new CapacityPage(app);
  await capacity.open();
  const card = capacity.window("Test", "short");
  await expect(card).toContainText("Estimated 2 h 0 min ago");
  await app.observe(id, 7);
  await expect(card).toContainText("Current");
  await expect(card).toContainText("Entered by you 0 min ago");
  await capacity.history("Test", "short");
  const figures = capacity.dialog().getByRole("list", { name: "Figures" });
  for (const text of ["7 requests", "20 requests", "12 requests", "estimate", "manual"])
    await expect(figures).toContainText(text);
});

/** One approved item on a requests window, sent and finished with the given run report. */
async function run(app, report, { provider = "codex", window = {} } = {}) {
  const goalId = await app.addGoal();
  const id = await app.addWindow({ provider, ...window });
  const item = await app.addItem({ title: "Parser", goalId, provider });
  app.run = { agent: provider, ...report };
  const sent = await app.dispatch(item);
  await app.finish(sent.id);
  return { window: id, dispatch: sent.id };
}

test("L2-013#3 cost and tokens from a run never move a requests window without a calibration", async ({ app }) => {
  const { window } = await run(app, { costUsd: 3.5, inputTokens: 90000, outputTokens: 1000 });
  expect((await app.window(window)).balance.remaining).toBe(2);
  expect((await app.state()).usage).toEqual([expect.objectContaining({ amount: 10, confirmed: false })]);
});

test("L2-013#4 a waiting time changes no allowance or reset", async ({ app }) => {
  const goalId = await app.addGoal();
  const id = await app.addWindow();
  const item = await app.addItem({ title: "Parser", goalId });
  app.waiting = { reason: "agent-limit", agent: "codex", until: "2029-06-01T00:00:00Z" };
  const sent = await app.dispatch(item);
  await app.api("POST", `/dispatch/${sent.id}/refresh`, {});
  await expect.poll(async () => (await app.dispatchState(sent.id)).waitingUntil).toContain("2029-06-01");
  const window = await app.window(id);
  expect([window.balance.remaining, window.reserve, Date.parse(window.reset)]).toEqual([
    12, 2, Date.parse("2031-01-01T00:00:00Z"),
  ]);
  expect(window.observations).toHaveLength(1);
});

test("L2-014#3 a calibrated figure is labelled estimated and links its calibration", async ({ app }) => {
  const capacity = new CapacityPage(app);
  await capacity.open();
  await app.click("Calibrations");
  await app.input("Provider").selectOption("codex");
  await app.input("One of this unit").selectOption("tokens");
  await app.input("Counts as this many").fill("0.001");
  await app.input("Of this unit").selectOption("requests");
  await app.click("Save calibration");
  const { window } = await run(app, { inputTokens: 3000, outputTokens: 1000 });
  expect((await app.window(window)).balance.remaining).toBe(8);
  await capacity.open();
  const card = capacity.window("Test", "short");
  await expect(card).toContainText("Estimated");
  await expect(card.getByRole("button", { name: /calibration: 1 tokens = 0.001 requests/ })).toBeVisible();
  await card.getByRole("button", { name: /calibration/ }).click();
  await expect(capacity.dialog().getByRole("list", { name: "Saved calibrations" })).toContainText("0.001 requests");
});

test("L2-015#2 an unobserved window is unknown, never zero or full", async ({ app }) => {
  const goalId = await app.addGoal();
  const id = await app.addWindow({ remaining: null, allowance: 50 });
  const item = await app.addItem({ title: "Parser", goalId });
  expect((await app.window(id)).balance.remaining).toBeNull();
  expect((await app.placement(item)).scheduled).toBe(false);
  const capacity = new CapacityPage(app);
  await capacity.open();
  await expect(capacity.window("Test", "short")).toContainText("Remaining unknown");
  await expect(capacity.window("Test", "short")).not.toContainText(/\b(0|50) requests (available|remaining)/);
});

test("L2-015#4 an estimated window is planned as an estimate and keeps the reserve", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const goalId = await app.addGoal();
  await app.addWindow({ renewHours: 5, allowance: 12, reset: "2027-01-01T05:00:00Z" });
  const fits = await app.addItem({ title: "Fits", goalId, estimate: 10 });
  await app.at("2027-01-01T06:00:00Z");
  expect((await app.placement(fits)).scheduled).toBe(true);
  expect((await app.state()).plan.explanation.usage).toContain("estimated");
  await app.editItem(fits, { estimates: [{ provider: "codex", amount: 11, unit: "requests" }] });
  expect((await app.placement(fits)).reason).toContain("8. short");
});

test("L2-016#4 settled usage is booked once and can be moved to the new window", async ({ app }) => {
  await app.at("2027-01-01T01:00:00Z");
  const goalId = await app.addGoal();
  const id = await app.addWindow({ renewHours: 5, allowance: 20, reset: "2027-01-01T05:00:00Z" });
  const item = await app.addItem({ title: "Parser", goalId });
  const sent = await app.dispatch(item);
  await app.at("2027-01-01T06:00:00Z");
  await app.finish(sent.id);
  expect((await app.state()).usage).toHaveLength(1);
  expect((await app.window(id)).balance.held).toBe(0);
  const capacity = new CapacityPage(app);
  await capacity.open();
  await capacity.history("Test", "short");
  await app.click("Move to the current period");
  await expect.poll(async () => (await app.window(id)).balance.remaining).toBe(10);
  expect((await app.state()).usage.filter((u) => !u.superseded)).toHaveLength(1);
});

test("L2-016#5 several missed resets advance each window once with no invented usage", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const id = await app.addWindow({ renewHours: 5, allowance: 20, reset: "2027-01-01T05:00:00Z" });
  await app.at("2027-01-04T00:00:00Z");
  await expect.poll(async () => Date.parse((await app.window(id)).reset)).toBeGreaterThan(Date.parse("2027-01-04"));
  const window = await app.window(id);
  expect(window.periods).toHaveLength(1);
  expect(window.observations).toHaveLength(2);
  expect((await app.state()).usage).toEqual([]);
});

test("L2-017#1 each provider says what it reports and leaves the rest to the owner", async ({ app }) => {
  const capacity = new CapacityPage(app);
  await capacity.open();
  for (const [name, reports] of [
    ["Claude Code", "tokens, turns and an estimated cost"],
    ["OpenAI Codex", "tokens and turns"],
    ["Google Antigravity", "no tokens, turns or cost"],
    ["GitHub Copilot", "no tokens, turns or cost"],
  ]) {
    await expect(capacity.provider(name)).toContainText(reports);
    await expect(capacity.provider(name)).toContainText("entered by you or unknown");
  }
});

const fact = (page, name) =>
  page.locator(".facts div").filter({ has: page.getByText(name, { exact: true }) }).locator("dd");

for (const provider of ["agy", "copilot"])
  test(`L2-017#2 ${provider} usage reads not reported, never zero`, async ({ app, page }) => {
    const { dispatch } = await run(app, {}, { provider });
    await app.open("/jobs?id=" + dispatch);
    for (const name of ["Tokens", "Turns", "Cost"]) await expect(fact(page, name)).toHaveText("not reported");
  });

test("L2-017#3 L2-017#4 a claude cost is the CLI estimate and turns are not requests", async ({ app, page }) => {
  const { window, dispatch } = await run(app, { turns: 3, costUsd: 1.25 }, { provider: "claude" });
  await app.open("/jobs?id=" + dispatch);
  await expect(fact(page, "Cost")).toHaveText("US$1.25, the CLI’s estimate, not a charge");
  await expect(fact(page, "Turns")).toHaveText("3");
  await expect(fact(page, "Held or used")).toHaveText("10 requests used, unconfirmed");
  expect((await app.window(window)).balance.remaining).toBe(2);
});

test("L2-019#4 L2-019#5 past periods and reset times are shown in full", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  await app.addWindow({
    zone: "Asia/Tokyo", renewHours: 5, allowance: 20, reset: "2027-01-01T05:00:00Z", remaining: 14,
  });
  await app.api("PUT", "/settings/zone", { zone: "UTC" });
  const capacity = new CapacityPage(app);
  await capacity.open();
  await expect(capacity.window("Test", "short")).toContainText("14:00 Asia/Tokyo, Fri 1 Jan, 05:00 your time");
  await app.at("2027-01-01T06:00:00Z");
  await capacity.open();
  await capacity.history("Test", "short");
  const periods = capacity.dialog().getByRole("list", { name: "Past periods" });
  for (const text of ["allowance 20", "used 6", "12 unused", "manual", "Current"])
    await expect(periods).toContainText(text);
});

test("L2-059#1 the clock drives freshness, resets and deferrals without waiting", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const goalId = await app.addGoal();
  const id = await app.addWindow({ reset: "2027-01-10T00:00:00Z" });
  const item = await app.addItem({ title: "Parser", goalId });
  await app.prefer(item, "defer", "2027-01-03T00:00:00Z");
  expect((await app.placement(item)).reason).toContain("Deferred");
  await app.at("2027-01-04T00:00:00Z");
  expect((await app.placement(item)).reason).not.toContain("Deferred");
  expect((await app.window(id)).balance.status).toBe("Stale");
  await app.at("2027-01-11T00:00:00Z");
  await expect.poll(async () => (await app.window(id)).balance.status).toBe("Unknown");
  expect((await app.api("GET", "/review")).from).toContain("2027-01-11");
});

test("L2-059#2 changing the time zone moves no instant", async ({ app, page }) => {
  await app.addWindow({ reset: "2031-01-01T12:00:00Z" });
  const before = (await app.state()).windows;
  await app.open("/settings");
  await app.input("Time zone").selectOption("Asia/Tokyo");
  await app.click("Save preferences");
  await expect.poll(async () => (await app.state()).zone).toBe("Asia/Tokyo");
  const after = (await app.state()).windows;
  expect(after[0].reset).toBe(before[0].reset);
  expect(after[0].observations).toEqual(before[0].observations);
  const capacity = new CapacityPage(app);
  await capacity.open();
  await expect(capacity.window("Test", "short")).toContainText("21:00 your time");
});
