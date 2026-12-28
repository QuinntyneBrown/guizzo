// Traces to: L2-026, L2-027, L2-028, L2-029, L2-049, L2-050
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { ReviewPage } from "../pages/review.page.mjs";
import { start } from "../pages/start.mjs";

// The clock starts on Friday 1 January 2027, so the week runs from 28 December to 3 January.
const NEXT_WEEK = "2027-01-08T12:00:00Z";

/** Sends, finishes and accepts one item. */
async function accept(app, send, title, changes = {}, before = null) {
  const sent = await send(title, changes);
  await app.finish(sent.id);
  if (before) await before(sent);
  await app.api("POST", `/dispatch/${sent.id}/evidence`, { verdicts: ["accepted"] });
  await app.api("POST", `/work/${sent.itemId}/close`, {});
  app.finished = false;
  return sent;
}

const measures = async (app) => (await app.state()).measures;
const unalign = (app) => ({ itemId }) => app.editItem(itemId, { contribution: 0 }, { approve: false });
const status = async (app, goalId, next) => {
  const goal = (await app.state()).goals.find((g) => g.id === goalId);
  await app.api("PUT", `/goals/${goalId}/status`, { status: next, version: goal.version });
};

test("L2-026#1 eight aligned and two unaligned points show as 80% with both totals", async ({ app }) => {
  const { send } = await start(app);
  await accept(app, send, "Parser", { effort: 8 });
  await accept(app, send, "Chore", { effort: 2 }, unalign(app));
  const review = new ReviewPage(app);
  await review.open();
  await expect(review.region("Alignment")).toContainText("80% (8 of 10 accepted points advance an active goal)");
});

test("L2-026#3 L2-026#4 only accepted points count, never tokens, requests or cost", async ({ app }) => {
  const { send } = await start(app);
  app.run = { inputTokens: 10, outputTokens: 10, costUsd: 1 };
  const first = await accept(app, send, "Parser", { effort: 3 });
  const before = (await measures(app)).alignment;
  const waiting = await send("Docs", { effort: 8 });
  await app.finish(waiting.id);
  const [entry] = (await app.state()).usage.filter((u) => u.dispatchId === first.id);
  await app.api("PUT", `/usage/${entry.id}`, { amount: 99 });
  expect((await measures(app)).alignment).toEqual(before);
  expect([before.aligned, before.total]).toEqual([3, 3]);
});

test("L2-026#5 pausing a goal later does not rewrite a past period", async ({ app }) => {
  const { goalId, send } = await start(app);
  await accept(app, send, "Parser", { effort: 5 });
  await app.at(NEXT_WEEK);
  await status(app, goalId, "Paused");
  const review = new ReviewPage(app);
  await review.open();
  await app.click("Previous week");
  await expect(review.region("Alignment")).toContainText("100% (5 of 5");
});

test("L2-027#1 each of the four drift conditions is listed with what it involves", async ({ app }) => {
  const { add, send } = await start(app);
  await accept(app, send, "Chore", { effort: 2 }, unalign(app));
  await app.addGoal({ title: "Idle goal", priority: 2 });
  await app.addGoal({ title: "Late goal", priority: 3, date: "2027-01-01" });
  await app.at(NEXT_WEEK);
  await add("Pointless", { contribution: 0, approve: false });
  const review = new ReviewPage(app);
  await review.open();
  await app.click("Previous week");
  const drift = review.region("Drift").getByRole("listitem");
  await expect(drift.filter({ hasText: "100% of accepted points advanced no goal" })).toContainText("Chore");
  await expect(drift.filter({ hasText: "Idle goal had no accepted work" })).toBeVisible();
  await expect(drift.filter({ hasText: "Late goal is past its target date" })).toBeVisible();
  await expect(drift.filter({ hasText: "contributes nothing" }).filter({ hasText: "Pointless" })).toBeVisible();
});

test("L2-027#2 with no drift the view says so for the named week", async ({ app }) => {
  const { send } = await start(app);
  await accept(app, send, "Parser");
  const review = new ReviewPage(app);
  await review.open();
  await expect(review.region("Drift")).toContainText("No drift detected for 28 December to 3 January.");
});

test("L2-028#2 L2-028#3 estimated figures are labelled and unknown windows are left out", async ({ app }) => {
  const { send } = await start(app, { allowance: 100 });
  await app.addWindow({ provider: "claude", account: "Demo", label: "weekly", remaining: null });
  const sent = await send("Parser");
  await app.finish(sent.id);
  const review = new ReviewPage(app);
  await review.open();
  const rows = review.region("Capacity efficiency, by window").getByRole("listitem");
  await expect(rows.filter({ hasText: "Test · short" })).toContainText("(estimated)");
  await expect(rows.filter({ hasText: "Demo · weekly" })).toContainText("unknown, left out of averages");
});

test("L2-028#4 windows in different units are reported separately", async ({ app }) => {
  await start(app);
  await app.addWindow({ label: "tokens", unit: "tokens", remaining: 900, allowance: 1000, reserve: 100 });
  await app.addWindow({ label: "monthly", remaining: 40, allowance: 50, reserve: 10 });
  const review = new ReviewPage(app);
  await review.open();
  const rows = review.region("Capacity efficiency, by window").getByRole("listitem");
  await expect(rows.filter({ hasText: "tokens" })).toContainText("100 of 900 tokens");
  await expect(rows.filter({ hasText: "monthly" })).toContainText("10 of 40 requests, 25%");
});

test("L2-029#1 each measure has a label, value and keyboard-reachable definition", async ({ app, page }) => {
  const { send } = await start(app, { allowance: 100 });
  await accept(app, send, "Parser");
  const review = new ReviewPage(app);
  await review.open();
  for (const name of ["Goal progress", "Alignment", "Capacity efficiency, by window"]) {
    await expect(review.region(name).getByRole("heading", { name })).toBeVisible();
    await expect(review.region(name)).toContainText(/\d|no outcome change/);
  }
  const open = page.getByRole("button", { name: "What the measures mean" });
  await open.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  for (const term of ["Goal progress", "Alignment", "Capacity efficiency"])
    await expect(dialog.getByRole("term").filter({ hasText: term })).toBeVisible();
  await expect(dialog).toContainText("never combined into one score");
  await page.keyboard.press("Escape");
  await open.click();
  await expect(dialog).toBeVisible();
});

test("L2-029#2 L2-029#3 full use and aligned work move no goal, and 0% stays 0%", async ({ app }) => {
  const { send } = await start(app, { remaining: 7, allowance: 7 });
  await accept(app, send, "Parser", { effort: 5 }, unalign(app));
  const { week, efficiency } = await measures(app).then((m) => ({ week: m.alignment, efficiency: m.efficiency }));
  expect([week.percent, efficiency[0].percent]).toEqual([0, 100]);
  const review = new ReviewPage(app);
  await review.open();
  await expect(review.region("Alignment")).toContainText("0% (0 of 5");
  await expect(review.region("Capacity efficiency, by window")).toContainText("100%");
  await expect(review.region("Goal progress")).toContainText("no outcome change was observed");
  expect((await app.state()).goals[0].progress).toBeNull();
});

test("L2-049#1 a week's review shows that week's records in every section", async ({ app }) => {
  const { goalId, send } = await start(app, { allowance: 100, renewHours: 24, reset: "2027-01-02T00:00:00Z" });
  await app.api("POST", `/goals/${goalId}/check-ins`, { value: 12, note: "", measured: "" });
  await accept(app, send, "Parser", { effort: 3 });
  app.status = "Failed";
  const broken = await send("Broken");
  await expect.poll(async () => (await app.dispatchState(broken.id)).status).toBe("failed");
  await app.at(NEXT_WEEK);
  const review = new ReviewPage(app);
  await review.open();
  await app.click("Previous week");
  await expect(review.region("Goal progress")).toContainText("Readers: 10 → 12 people");
  await expect(review.region("Alignment")).toContainText("100%");
  await expect(review.region("Capacity efficiency, by window")).toContainText("requests");
  await expect(review.region("Completed and failed")).toContainText("Parser");
  await expect(review.region("Completed and failed")).toContainText("Broken");
  await expect(review.region("Drift")).toBeVisible();
  await expect(review.region("Estimate accuracy")).toContainText("Parser, requests");
});

test("L2-049#2 an empty section says so and shows no zero for unknown", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  await app.addGoal();
  const review = new ReviewPage(app);
  await review.open();
  await expect(review.region("Alignment")).toContainText("No accepted work this week.");
  await expect(review.region("Alignment")).not.toContainText("0%");
  await expect(review.region("Capacity efficiency, by window")).toContainText("No allowance window closed in this week.");
  await expect(review.region("Completed and failed")).toContainText("Nothing was accepted or failed.");
  await expect(review.region("Estimate accuracy")).toContainText("None finished this week.");
});

test("L2-049#3 later data marks a closed week revised", async ({ app, page }) => {
  const { send } = await start(app);
  const sent = await accept(app, send, "Parser");
  await app.at(NEXT_WEEK);
  const review = new ReviewPage(app);
  await review.open();
  await app.click("Previous week");
  await expect(review.region("Estimate accuracy")).toContainText("Parser");
  await expect(page.getByText("Revised:")).toHaveCount(0);
  const [entry] = (await app.state()).usage.filter((u) => u.dispatchId === sent.id);
  await app.api("PUT", `/usage/${entry.id}`, { amount: 9 });
  await expect(page.getByText("Revised:", { exact: false })).toBeVisible();
});

test("L2-050#1 accepted work with no check-in reports no outcome change", async ({ app }) => {
  const { send } = await start(app);
  await accept(app, send, "Parser");
  const review = new ReviewPage(app);
  await review.open();
  await expect(review.region("Completed and failed")).toContainText("Parser");
  await expect(review.region("Goal progress")).toContainText("no outcome change was observed");
});

test("L2-050#2 accuracy gives a difference per unit, or says not comparable", async ({ app }) => {
  const { send } = await start(app, { unit: "tokens", remaining: 10000 });
  const tokens = { estimates: [{ provider: "codex", amount: 500, unit: "tokens" }] };
  app.run = { inputTokens: 500, outputTokens: 100 };
  await accept(app, send, "Parser", tokens);
  app.run = null;
  await accept(app, send, "Docs", tokens);
  const review = new ReviewPage(app);
  await review.open();
  const region = review.region("Estimate accuracy");
  await expect(region).toContainText("Estimated 500, reported 600: difference 100");
  await expect(region).toContainText("not comparable");
});
