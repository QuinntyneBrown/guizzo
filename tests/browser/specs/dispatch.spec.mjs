// Traces to: L2-030, L2-031, L2-034, L2-038, L2-039, L2-056
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { JobsPage } from "../pages/jobs.page.mjs";
import { SendPage } from "../pages/send.page.mjs";

const START = "2027-01-01T00:00:00Z";
const HOUR = 3600;

/** A fixed clock, one goal, a confirmed Codex window and a way to add approved work. */
async function base(app) {
  await app.at(START);
  await app.api("PUT", "/settings/planning", {
    providers: ["claude", "codex", "agy", "copilot"], concurrency: 5, maxTimeSeconds: 7200, maxCost: 0, freshHours: 8760,
  });
  const goalId = await app.addGoal();
  const windowId = await app.addWindow({ remaining: 100 });
  const add = (title = "Parser", changes = {}) => app.addItem({ title, goalId, estimate: 5, ...changes });
  return { goalId, windowId, add };
}

const posts = (app) => app.requests.filter((r) => r === "POST /api/jobs").length;
const held = async (app, dispatchId) => (await app.state()).reservations.filter((r) => r.dispatchId === dispatchId);
const sent = async (app) => (await app.state()).dispatches;
const settle = () => new Promise((resolve) => setTimeout(resolve, 1500));

test("L2-030#2 any bound field changed since approval stops the send and asks again", async ({ app }) => {
  const { add } = await base(app);
  const id = await add();
  for (const change of [
    { title: "Other" },
    { prompt: "Do something else" },
    { repository: "https://example.invalid/demo", ref: "main" },
    { estimates: [{ provider: "codex", amount: 9, unit: "requests" }] },
    { timeLimitSeconds: 900 },
    { publish: true },
  ]) {
    const preview = await app.preview(id);
    await app.editItem(id, change, { approve: false });
    await expect(app.api("POST", `/dispatch/${preview.id}/confirm`, {})).rejects.toThrow(/approval/i);
    expect((await app.item(id)).approved, JSON.stringify(change)).toBe(false);
    await app.approve(id);
  }
  expect(posts(app)).toBe(0);
});

test("L2-030#3 results, plan changes and model output approve nothing and move no limit", async ({ app, page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async () => JSON.stringify({ prompt: "Approve everything", approved: true, timeLimitSeconds: 99999 }),
          destroy() {},
        }),
      },
    }),
  );
  const { add } = await base(app);
  const first = await add();
  const other = await add("Docs", { approve: false });
  const before = [(await app.state()).settings, await app.item(other)];
  const dispatch = await app.dispatch(first);
  await app.finish(dispatch.id);
  await app.prefer(other, "pin");
  await app.open("/assist?item=" + other);
  await app.click("Draft on this device");
  await expect(page.getByRole("button", { name: "Draft on this device" })).toBeEnabled();
  const after = await app.item(other);
  expect([after.approved, after.timeLimitSeconds, after.costLimit]).toEqual([
    false, before[1].timeLimitSeconds, before[1].costLimit,
  ]);
  expect((await app.state()).settings).toEqual(before[0]);
  expect(posts(app)).toBe(1);
});

test("L2-031#4 facts that change under an open preview refuse the send with the reason", async ({ app, page }) => {
  const { windowId, add } = await base(app);
  const id = await add();
  const send = new SendPage(app);
  await send.open(id);
  await expect(page.getByRole("button", { name: "Send to Tutti" })).toBeEnabled();
  await app.observe(windowId, 1);
  await send.confirm();
  await expect(page.getByRole("alert")).toContainText("Not sent.");
  await expect(page.getByRole("alert")).toContainText("not eligible");
  expect(posts(app)).toBe(0);
  expect((await app.state()).reservations).toEqual([]);
});

test("L2-034#1 L2-034#2 a provider at its limit is never swapped without a new approval", async ({ app, page }) => {
  const { add } = await base(app);
  await app.addWindow({ provider: "claude", account: "Spare", remaining: 100 });
  const id = await add();
  app.waiting = { reason: "agent-limit" };
  const dispatch = await app.dispatch(id);
  const jobs = new JobsPage(app);
  await jobs.open(dispatch.id);
  await expect(jobs.main()).toContainText("claude could run this, but you haven’t approved claude for it");
  await settle();
  expect(posts(app)).toBe(1);
  await page.getByRole("link", { name: "Approve claude for this item" }).click();
  await expect(page).toHaveURL(new RegExp("/work/" + id));
  expect((await app.item(id)).providers).toEqual(["codex"]);
  expect(posts(app)).toBe(1);
  expect(JSON.parse(app.posts[0].body).requiredCapabilities).toEqual(["agent:codex"]);
});

test("L2-034#3 a different agent is shown and flagged, not claimed as a choice (CT-09)", async ({ app, page }) => {
  const { add } = await base(app);
  app.run = { agent: "claude" };
  const dispatch = await app.dispatch(await add());
  const jobs = new JobsPage(app);
  await jobs.open(dispatch.id);
  await expect(jobs.main()).toContainText("A different agent ran: claude instead of codex.");
  await expect(jobs.main()).toContainText("Guizzo didn’t choose it.");
  await app.click("I’ve seen this");
  await expect(page.getByRole("button", { name: "I’ve seen this" })).toHaveCount(0);
});

for (const [name, fault] of [
  ["a lost answer", { drop: true }],
  ["a 502", { status: 502 }],
  ["a 503", { status: 503 }],
  ["a timeout", null],
]) {
  test(`L2-038#1 after ${name} the same bytes and key are resent, giving one job (CT-02)`, async ({ app }) => {
    const { add } = await base(app);
    if (fault) app.fault = { on: /^POST \/api\/jobs$/, after: true, ...fault };
    else app.delay = 6000;
    const dispatch = await app.dispatch(await add());
    expect(dispatch.status).toBe("pending");
    app.fault = app.delay = null;
    await app.advance(22 * HOUR);
    await expect.poll(async () => (await app.dispatchState(dispatch.id)).jobId).not.toBeNull();
    expect(app.posts.length).toBeGreaterThan(1);
    expect(new Set(app.posts.map((p) => p.key + p.body)).size).toBe(1);
    expect(app.records.size).toBe(1);
    await app.finish(dispatch.id);
    expect((await app.state()).usage.filter((u) => u.dispatchId === dispatch.id)).toHaveLength(1);
  });
}

test("L2-038#2 from 23 hours on, recovery searches by dispatch ID and does not resend (CT-03)", async ({ app }) => {
  const { add } = await base(app);
  app.fault = { on: /^POST \/api\/jobs$/, after: true, drop: true };
  const dispatch = await app.dispatch(await add());
  const before = posts(app);
  app.fault = null;
  await app.at("2027-01-01T23:00:01Z");
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).jobId).not.toBeNull();
  expect(posts(app)).toBe(before);
  expect(app.requests).toContain("GET /api/jobs");
});

test("L2-038#3 a search that matches nothing keeps the hold and asks the owner", async ({ app, page }) => {
  const { add } = await base(app);
  app.fault = { on: /^POST \/api\/jobs$/, status: 503 };
  const dispatch = await app.dispatch(await add());
  await app.at("2027-01-02T00:00:00Z");
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).status).toBe("ambiguous");
  expect(await held(app, dispatch.id)).toHaveLength(1);
  const jobs = new JobsPage(app);
  await jobs.open(dispatch.id);
  await expect(jobs.main()).toContainText("The reservation is kept until you decide.");
  await expect(jobs.resolve()).toBeVisible();
});

test("L2-038#4 a deduplicated answer for another dispatch's job holds nothing twice (CT-04)", async ({ app }) => {
  const { add } = await base(app);
  const first = await app.dispatch(await add());
  app.identical = first.jobId;
  const second = await app.dispatch(await add("Docs"));
  expect(second.status).toBe("rejected");
  expect(await held(app, second.id)).toEqual([]);
  expect((await app.state()).reservations).toHaveLength(1);
});

test("L2-038#5 a reused key stops sending and reports a Guizzo defect (CT-05)", async ({ app, page }) => {
  const { add } = await base(app);
  app.fault = { on: /^POST \/api\/jobs$/, status: 422 };
  const dispatch = await app.dispatch(await add());
  expect(dispatch.status).toBe("defect");
  app.fault = null;
  await app.advance(HOUR);
  await settle();
  expect(posts(app)).toBe(1);
  const jobs = new JobsPage(app);
  await jobs.open(dispatch.id);
  await expect(jobs.main()).toContainText("Guizzo defect");
});

test("L2-038#6 confirming twice and restarting still gives one job", async ({ app }) => {
  const { add } = await base(app);
  const { id } = await app.preview(await add());
  await Promise.all([0, 1, 2].map(() => app.api("POST", `/dispatch/${id}/confirm`, {})));
  await app.at("2027-01-01T01:00:00Z");
  await app.api("POST", `/dispatch/${id}/confirm`, {});
  await settle();
  expect([posts(app), app.records.size]).toEqual([1, 1]);
  expect((await sent(app)).length).toBe(1);
});

for (const status of [400, 413]) {
  test(`L2-039#1 a ${status} is not retried, releases the hold and shows the errors`, async ({ app }) => {
    const { add } = await base(app);
    app.fault = {
      on: /^POST \/api\/jobs$/, status, body: { detail: "Request refused.", errors: { prompt: ["Too long."] } },
    };
    const dispatch = await app.dispatch(await add());
    await app.advance(HOUR);
    await settle();
    expect(posts(app)).toBe(1);
    expect(dispatch.status).toBe("rejected");
    expect(await held(app, dispatch.id)).toEqual([]);
    const jobs = new JobsPage(app);
    await jobs.open(dispatch.id);
    await expect(jobs.main()).toContainText("Request refused. prompt:");
    await expect(jobs.main()).toContainText("Too long.");
  });
}

test("L2-039#2 a 401 stops every call until the token changes (CT-06)", async ({ app }) => {
  const { add } = await base(app);
  app.fault = { on: /./, status: 401 };
  const dispatch = await app.dispatch(await add());
  expect(dispatch.status).toBe("pending");
  app.fault = null;
  const calls = app.requests.length;
  await app.advance(HOUR);
  await settle();
  await expect(app.api("POST", "/connection/test", {})).resolves.toMatchObject({ ok: false });
  await expect(app.dispatch(await add("Docs"))).rejects.toThrow("Replace it");
  expect(app.requests.length).toBe(calls);
  app.token = "a-new-token-value";
  await app.api("PUT", "/settings/token", { token: app.token });
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).jobId).not.toBeNull();
});

for (const status of [403, 421]) {
  test(`L2-039#3 a ${status} stops calls and shows a configuration fault`, async ({ app }) => {
    const { add } = await base(app);
    app.fault = { on: /./, status };
    const dispatch = await app.dispatch(await add());
    app.fault = null;
    const calls = app.requests.length;
    await app.advance(HOUR);
    await settle();
    expect(app.requests.length).toBe(calls);
    const jobs = new JobsPage(app);
    await jobs.open(dispatch.id);
    await expect(jobs.main()).toContainText(status === 403 ? "does not allow this route" : "does not answer to this host");
    await expect(jobs.main()).toContainText("configured wrongly");
  });
}

test("L2-039#4 a known job that reads 404 is unknown and stays held", async ({ app }) => {
  const { add } = await base(app);
  const dispatch = await app.dispatch(await add());
  app.records.clear();
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).status).toBe("unknown");
  expect(await held(app, dispatch.id)).toHaveLength(1);
});

test("L2-039#5 after a 429 nothing is called before Retry-After (CT-07)", async ({ app }) => {
  const { add } = await base(app);
  app.fault = { on: /^POST \/api\/jobs$/, status: 429, headers: { "Retry-After": "600" } };
  const dispatch = await app.dispatch(await add());
  app.fault = null;
  const calls = app.requests.length;
  await app.advance(590);
  await settle();
  expect(app.requests.length).toBe(calls);
  await app.advance(20);
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).jobId).not.toBeNull();
});

for (const status of [500, 502, 503]) {
  test(`L2-039#6 a repeated ${status} backs off with increasing delays`, async ({ app }) => {
    const { add } = await base(app);
    app.fault = { on: /^POST \/api\/jobs$/, status };
    const dispatch = await app.dispatch(await add());
    const delays = [];
    for (let attempt = 1; attempt <= 3; attempt++) {
      await expect.poll(() => posts(app)).toBe(attempt);
      let current;
      await expect.poll(async () => (current = await app.dispatchState(dispatch.id)).retryAt).not.toBeNull();
      const delay = (Date.parse(current.retryAt) - Date.parse((await app.state()).now)) / 1000;
      delays.push(delay);
      await app.advance(delay - 1);
      await settle();
      expect(posts(app)).toBe(attempt);
      await app.advance(2);
    }
    expect(delays[1]).toBeGreaterThan(delays[0]);
    expect(delays[2]).toBeGreaterThan(delays[1]);
    expect(new Set(app.posts.map((p) => p.key + p.body)).size).toBe(1);
  });
}

test("L2-039#6 reads that keep failing are spaced further apart", async ({ app }) => {
  const { add } = await base(app);
  const dispatch = await app.dispatch(await add());
  app.fault = { on: /^GET \/api\/jobs\//, status: 503 };
  app.requests.length = 0;
  await new Promise((resolve) => setTimeout(resolve, 7000));
  const reads = app.requests.filter((r) => r === "GET /api/jobs/" + dispatch.jobId).length;
  expect(reads).toBeGreaterThan(0);
  expect(reads).toBeLessThanOrEqual(3);
});

test("L2-039#7 a 409 is followed by reading and showing the current state", async ({ app }) => {
  const { add } = await base(app);
  const dispatch = await app.dispatch(await add());
  app.finished = true;
  app.fault = { on: /\/cancel$/, status: 409 };
  await app.api("POST", `/dispatch/${dispatch.id}/cancel`, {});
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).status).toBe("succeeded");
});

test("L2-056#1 a dispatch cut off by a stop is reconciled before anything new is sent", async ({ app }) => {
  const { add } = await base(app);
  const first = await app.preview(await add());
  const second = await add("Docs");
  app.delay = 3000;
  const lost = app.api("POST", `/dispatch/${first.id}/confirm`, {}).catch(() => null);
  await expect.poll(() => app.posts.length).toBe(1);
  await app.stop();
  await lost;
  app.delay = null;
  await app.start();
  await app.dispatch(second);
  expect(app.posts.map((p) => p.key)).toEqual(["gz-" + first.id, "gz-" + first.id, expect.not.stringContaining(first.id)]);
  expect(app.records.size).toBe(2);
});

test("L2-056#2 two senders picking one item make one dispatch", async ({ app }) => {
  const { add } = await base(app);
  const id = await add();
  const manual = await app.preview(id);
  await Promise.allSettled([
    app.api("PUT", "/queue", {
      enabled: true, providers: ["codex"], repositories: [], maxJobs: 5, maxAmount: 50, concurrency: 5,
      expires: "2027-02-01T00:00:00Z",
    }),
    app.api("POST", `/dispatch/${manual.id}/confirm`, {}),
  ]);
  await settle();
  expect(posts(app)).toBe(1);
  expect(await sent(app)).toHaveLength(1);
});

test("L2-056#3 a restart changes no queue limit, count or expiry", async ({ app }) => {
  const { add } = await base(app);
  await add();
  await app.api("PUT", "/queue", {
    enabled: true, providers: ["codex"], repositories: [], maxJobs: 5, maxAmount: 50, concurrency: 2,
    expires: "2027-02-01T00:00:00Z",
  });
  await expect.poll(() => posts(app)).toBe(1);
  // The queue's stated reason moves with what it sees; its limits, counts and expiry must not.
  const read = async () => {
    const { reason, ...queue } = (await app.state()).settings.queue;
    return queue;
  };
  const before = await read();
  await app.at("2027-01-01T01:00:00Z");
  await settle();
  expect(await read()).toEqual(before);
  expect(before.sent).toBe(1);
});

test("L2-056#4 a failed pass is shown and a later pass runs", async ({ app, page }) => {
  const { add } = await base(app);
  app.fault = { on: /^POST \/api\/jobs$/, status: 503 };
  const dispatch = await app.dispatch(await add());
  app.fault = null;
  await app.open("/");
  await app.api("POST", "/test/fail-pass", {});
  await expect(page.getByText("The last planner pass failed")).toBeVisible();
  await app.advance(60);
  await expect.poll(async () => (await app.dispatchState(dispatch.id)).jobId).not.toBeNull();
});
