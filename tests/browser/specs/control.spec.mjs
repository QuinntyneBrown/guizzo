// Traces to: L2-033, L2-041, L2-044
import { expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { test } from "../pages/guizzo.mjs";
import { JobsPage } from "../pages/jobs.page.mjs";
import { SendPage } from "../pages/send.page.mjs";
import { start } from "../pages/start.mjs";

const settle = () => new Promise((resolve) => setTimeout(resolve, 1500));
const calls = (app, suffix) => app.requests.filter((r) => r.startsWith("POST") && r.endsWith(suffix)).length;
const held = async (app, id) => (await app.state()).reservations.filter((r) => r.dispatchId === id);
const status = async (app, id) => (await app.dispatchState(id)).status;
const usage = async (app, id) => (await app.state()).usage.filter((u) => u.dispatchId === id);

async function cancel(app, id) {
  await new JobsPage(app).open(id);
  await app.click("Cancel job");
  await app.page.getByRole("dialog").getByRole("button", { name: "Cancel job" }).click();
  await expect(app.page.getByRole("dialog")).toHaveCount(0);
}

test("L2-033#1 stopping sends nothing more, cancels nothing and says jobs continue", async ({ app, page }) => {
  const { add, send } = await start(app);
  const { id } = await send();
  await new JobsPage(app).open();
  await app.click("Stop dispatch");
  await page.getByRole("dialog").getByRole("button", { name: "Stop dispatch" }).click();
  await expect(page.getByRole("main")).toContainText("Dispatch is stopped. Running jobs continue.");
  await expect(app.dispatch(await add("Docs"))).rejects.toThrow("Dispatch is stopped");
  await settle();
  expect([calls(app, "/api/jobs"), calls(app, "/cancel"), await status(app, id)]).toEqual([1, 0, "running"]);
});

test("L2-033#2 confirming cancel sends one request for that job", async ({ app }) => {
  const { send } = await start(app);
  const first = await send();
  await send("Docs");
  app.cancelRequested = true;
  await cancel(app, first.id);
  await settle();
  expect(app.requests.filter((r) => r.endsWith("/cancel"))).toEqual([`POST /api/jobs/${first.jobId}/cancel`]);
  await expect(app.api("POST", `/dispatch/${first.id}/cancel`, {})).rejects.toThrow("already requested");
});

test("L2-033#3 a retry is a new dispatch and leaves the old record alone", async ({ app, page }) => {
  const { send } = await start(app);
  app.status = "Failed";
  const first = await send();
  await expect.poll(() => status(app, first.id)).toBe("failed");
  const old = await app.dispatchState(first.id);
  app.status = null;
  await new JobsPage(app).open(first.id);
  await app.click("Retry");
  await app.click("Approve and preview");
  const preview = new SendPage(app);
  await expect(preview.body()).toBeVisible();
  expect(calls(app, "/api/jobs")).toBe(1);
  await preview.confirm();
  await expect(preview.sent()).toBeVisible();
  await expect.poll(() => calls(app, "/api/jobs")).toBe(2);
  const [a, b] = app.posts;
  expect(a.key).not.toBe(b.key);
  const { dispatches, reservations } = await app.state();
  expect(dispatches.map((d) => d.id)).toHaveLength(2);
  expect(reservations.map((r) => r.dispatchId)).not.toContain(first.id);
  expect(dispatches.find((d) => d.id === first.id)).toEqual(old);
});

test("L2-033#4 an unfinished or ambiguous dispatch refuses a retry", async ({ app }) => {
  const { send } = await start(app);
  const running = await send();
  await expect(app.api("POST", `/dispatch/${running.id}/retry-preview`, {})).rejects.toThrow("Resolve this dispatch");
  app.fault = { on: /^POST \/api\/jobs$/, status: 503 };
  const lost = await send("Docs");
  app.fault = null;
  await app.at("2027-01-02T00:00:00Z");
  await expect.poll(() => status(app, lost.id)).toBe("ambiguous");
  await expect(app.api("POST", `/dispatch/${lost.id}/retry-preview`, {})).rejects.toThrow("Resolve this dispatch");
  await app.api("POST", `/dispatch/${lost.id}/resolve`, { outcome: "did-not-run", amount: null });
  await expect(app.api("POST", `/dispatch/${lost.id}/retry-preview`, {})).resolves.toHaveProperty("id");
});

test("L2-041#1 a cancelled queued job settles its reservation", async ({ app, page }) => {
  const { send } = await start(app);
  app.status = "Queued";
  const { id } = await send();
  app.run = null;
  await cancel(app, id);
  app.status = "Cancelled";
  await expect.poll(() => status(app, id)).toBe("cancelled");
  await expect(page.getByRole("main")).toContainText("Cancelled");
  expect(await held(app, id)).toEqual([]);
});

test("L2-041#2 a cancel that is only requested shows cancelling and keeps the hold", async ({ app, page }) => {
  const { send } = await start(app);
  const { id } = await send();
  app.cancelRequested = true;
  await cancel(app, id);
  await settle();
  await expect(page.getByRole("main")).toContainText("Cancelling");
  expect(await held(app, id)).toHaveLength(1);
});

test("L2-041#3 success after a cancel wins and settles once (CT-11)", async ({ app }) => {
  const { send } = await start(app);
  const { id } = await send();
  app.cancelRequested = true;
  await cancel(app, id);
  await app.finish(id);
  await app.api("POST", `/dispatch/${id}/refresh`, {});
  expect([await status(app, id), (await usage(app, id)).length]).toEqual(["succeeded", 1]);
});

test("L2-041#4 capacity a cancelled job used stays used", async ({ app }) => {
  const { windowId, send } = await start(app, { unit: "tokens", remaining: 10000 });
  const { id } = await send("Parser", { estimates: [{ provider: "codex", amount: 500, unit: "tokens" }] });
  app.run = { inputTokens: 100, outputTokens: 20 };
  await cancel(app, id);
  app.status = "Cancelled";
  await expect.poll(() => status(app, id)).toBe("cancelled");
  expect(await usage(app, id)).toMatchObject([{ amount: 120, confirmed: true }]);
  expect((await app.window(windowId)).balance.available).toBeLessThanOrEqual(10000 - 120);
});

function trail(app) {
  const db = new DatabaseSync(app.db, { readOnly: true });
  try {
    return db.prepare("select * from Audit order by Id").all();
  } finally {
    db.close();
  }
}

test("L2-044#1 every listed event leaves a record with time, actor and outcome", async ({ app }) => {
  const { add, send, windowId } = await start(app, { unit: "tokens", remaining: 10000 });
  const tokens = { estimates: [{ provider: "codex", amount: 500, unit: "tokens" }] };
  app.fault = { on: /^POST \/api\/jobs$/, after: true, status: 503 };
  const first = await send("Parser", tokens);
  app.fault = null;
  await app.advance(60);
  await expect.poll(() => status(app, first.id)).toBe("running");
  app.cancelRequested = true;
  await cancel(app, first.id);
  app.run = { inputTokens: 100, outputTokens: 20 };
  await app.finish(first.id);
  const [entry] = await usage(app, first.id);
  await app.api("PUT", `/usage/${entry.id}`, { amount: 150 });
  app.finished = false;
  app.fault = { on: /^POST \/api\/jobs$/, status: 400 };
  const refused = await send("Docs", tokens);
  app.fault = { on: /^POST \/api\/jobs$/, status: 429 };
  const limited = await send("More", tokens);
  app.fault = null;
  await app.api("PUT", "/queue", { enabled: false });
  const records = trail(app);
  const events = (id) => records.filter((r) => r.DispatchId === id).map((r) => r.Event);
  for (const expected of [
    "Preview confirmed", "Sent", "No confirmation", "Resent the same request", "Accepted (already known)",
    "Cancel requested", "Cancel answered", "Finished", "Usage settled", "Usage corrected",
  ])
    expect(events(first.id), expected).toContain(expected);
  expect(events(refused.id)).toContain("Refused 400");
  expect(events(limited.id)).toContain("Refused 429");
  expect(records.map((r) => r.Event)).toEqual(expect.arrayContaining(["Approved " + first.itemId, "Queue turned off"]));
  for (const record of records) {
    expect(Date.parse(record.At), record.Event).not.toBeNaN();
    expect([record.Actor, record.Outcome].every(Boolean), record.Event).toBe(true);
  }
});

test("L2-044#2 a dispatch's history runs from approval to settlement", async ({ app, page }) => {
  const { send } = await start(app);
  const { id } = await send();
  await app.finish(id);
  await new JobsPage(app).open(id);
  await app.click("History");
  const events = page.getByRole("list", { name: "Events" }).getByRole("listitem");
  await expect(events.first()).toContainText("Approved");
  await expect(events.last()).toContainText("Usage settled");
  const text = (await events.allTextContents()).join("\n");
  const at = ["Approved", "Preview confirmed", "Sent", "Accepted", "Finished", "Usage settled"].map((e) => text.indexOf(e));
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at).not.toContain(-1);
});

test("L2-044#3 the trail holds no secret and offers no edit", async ({ app, page }) => {
  app.token = "secret-token-" + crypto.randomUUID();
  const { send } = await start(app);
  await app.api("PUT", "/settings/token", { token: app.token });
  const { id } = await send();
  await app.finish(id);
  expect(JSON.stringify(trail(app))).not.toContain(app.token);
  await new JobsPage(app).open(id);
  await app.click("History");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Records can’t be edited.");
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /edit|delete|remove/i })).toHaveCount(0);
  for (const method of ["PUT", "DELETE"])
    await expect(app.api(method, `/dispatch/${id}/history`, {})).rejects.toThrow();
});
