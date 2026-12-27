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
  await app.click("Preview fixture request");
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
// Traces to: L2-016, L2-071
test("L2-016#3 L2-071#4 reset during execution and duplicate settlement", async ({
  app,
}) => {
  await app.stop();
  app.time = "2027-01-01T01:00:00Z";
  await app.start();
  await setup(app);
  const s = await app.read();
  const first = {
    ...s.windows[0],
    allowance: 20,
    renewHours: 5,
    reset: "2027-01-01T05:00:00Z",
  };
  await app.write("windows", first);
  const id = s.plan[0].item.id;
  await app.write("dispatch", { id });
  await app.stop();
  app.time = "2027-01-01T06:00:00Z";
  await app.start();
  expect((await app.read()).capacity[0].available).toBe(8);
  await app.write("result", { id });
  const done = await app.write("result", { id });
  expect(done.capacity[0].available).toBe(18);
  expect(done.settlements.filter((s) => s.window === first.id)).toEqual([
    expect.objectContaining({
      amount: 10,
      period: "2027-01-01T05:00:00+00:00",
    }),
  ]);
  expect(done.windows[1].remaining).toBe(30);
  await app.write("override", {
    id: s.plan.find((d) => d.item.title === "Too large").item.id,
    mode: "pin",
  });
  const second = (await app.read()).plan[0].item.id;
  await app.write("dispatch", { id: second });
  expect((await app.write("result", { id: second })).windows[0].remaining).toBe(
    9,
  );
});
// Traces to: L2-007, L2-008, L2-025
test("L2-007#3 explain the next action from empty through approval", async ({
  app,
  page,
}) => {
  await expect(page.getByText("Next action · Create a goal")).toBeVisible();
  await setup(app);
  await expect(page.getByText(/Why now · priority 1/)).toBeVisible();
  await expect(page.getByText(/Earliest reset/)).toBeVisible();
  const state = await app.read();
  await app.write("windows", { ...state.windows[0], remaining: null });
  await page.reload();
  await expect(page.getByText(/Enter allowances/)).toBeVisible();
});
// Traces to: L2-021, L2-022, L2-023, L2-019
test("L2-021#5 L2-023#1 L2-023#2 L2-023#3 L2-019#2 L2-022#1 exact fit with zero reserve and stable order", async ({
  app,
}) => {
  await setup(app);
  const s = await app.read();
  const original = s.plan[0].item;
  await app.write("windows", { ...s.windows[0], reserve: 0, remaining: 10 });
  const make = async (title, estimate, value, id = "") => {
    const initial = await app.write("items", {
      ...original,
      title,
      estimate,
      value,
      id,
    });
    return app.write("items", {
      ...initial.plan.find((d) => d.item.title === title).item,
      approved: true,
    });
  };
  const seven = await make("Test", 7, 5, original.id);
  expect(seven.capacity[0].unused).toBe(3);
  expect(seven.plan).toHaveLength(3);
  await make("Review", 5, 3);
  const result = await make("Docs", 3, 2);
  expect(
    result.plan
      .filter((d) => d.reason === "Scheduled")
      .map((d) => d.item.title),
  ).toEqual(["Test", "Docs"]);
  expect(result.plan.find((d) => d.item.title === "Review").reason).toContain(
    "8. short",
  );
  expect(result.capacity[0].unused).toBe(0);
  await app.stop();
  await app.start();
  expect((await app.read()).plan).toEqual(result.plan);
});
// Traces to: L2-030, L2-031
test("L2-030#1 L2-030#4 L2-031#1 L2-031#2 L2-031#3 exact bytes and manual confirmation", async ({
  app,
  page,
}) => {
  await setup(app);
  await app.click("Preview fixture request");
  const preview = page.getByRole("region", { name: "Dispatch preview" });
  await expect(preview).toContainText("127.0.0.1");
  await expect(preview).toContainText("weekly · 10 requests");
  await expect(preview).toContainText("short · 10 requests");
  await app.click("Cancel preview");
  expect(app.jobs.size).toBe(0);
  expect((await app.read()).capacity[0].held).toBe(0);
  await app.click("Preview fixture request");
  const bytes = await preview.locator("pre").textContent();
  expect(JSON.parse(bytes)).toMatchObject({
    localOnly: true,
    pushBranch: false,
    maxAttempts: 1,
    timeLimitSeconds: 1800,
  });
  await app.click("Confirm fixture dispatch");
  await expect(page.getByText("Running · 10 held")).toBeVisible();
  expect([...app.jobs.values()]).toEqual([bytes]);
});
// Traces to: L2-024
test("L2-024#1 compare reserve without saving", async ({ app, page }) => {
  await setup(app);
  const before = await app.read();
  await app.click("What if");
  await app.input("Proposed reserve").fill("4");
  await app.click("Compare plans");
  await expect(page.getByRole("region", { name: "Simulation" })).toContainText(
    "Regression · Scheduled → 8. short",
  );
  expect((await app.read()).revision).toBe(before.revision);
  expect((await app.read()).windows).toEqual(before.windows);
  expect(app.jobs.size).toBe(0);
});
// Traces to: L2-005, L2-071
test("L2-005#3 L2-071#5 block dependent work until evidence is accepted", async ({
  app,
  page,
}) => {
  await setup(app);
  const base = (await app.read()).plan[0].item;
  const saved = await app.write("items", {
    ...base,
    id: "",
    title: "Review",
    dependency: base.id,
    estimate: 1,
  });
  await app.write("items", {
    ...saved.plan.find((d) => d.item.title === "Review").item,
    approved: true,
  });
  await page.reload();
  await expect(page.locator("[aria-label=Plan]")).toContainText(
    "Review · 2. Waiting for Regression",
  );
  await expect(page.locator("[aria-label=Plan]")).toContainText(
    "Too large · 8. short",
  );
  await app.write("dispatch", { id: base.id });
  const done = await app.write("result", { id: base.id });
  expect(done.plan.find((d) => d.item.title === "Review").reason).toContain(
    "Waiting for Regression",
  );
});
test("L2-071#3 unknown blocks automatic and manual fixture dispatch", async ({
  app,
}) => {
  await setup(app);
  const s = await app.read();
  await app.write("windows", { ...s.windows[0], remaining: null });
  await expect(
    app.write("dispatch", { id: s.plan[0].item.id }),
  ).rejects.toThrow("eligibility");
  expect(app.jobs.size).toBe(0);
});
test("L2-071#2 overlapping limits hold for all four profiles", async ({
  app,
  page,
}) => {
  await setup(app);
  const s = await app.read();
  for (const provider of ["claude", "agy", "copilot"]) {
    const w = await app.write("windows", { ...s.windows[0], provider });
    const window = w.windows.at(-1).id;
    await app.write("windows", { ...s.windows[1], provider, remaining: 10 });
    const items = await app.write("items", {
      ...s.plan[0].item,
      id: "",
      title: provider,
      window,
    });
    const result = await app.write("items", {
      ...items.plan.find((d) => d.item.title === provider).item,
      approved: true,
    });
    expect(result.plan.find((d) => d.item.title === provider).reason).toContain(
      "8. weekly",
    );
  }
  await page.reload();
  await page.getByText(/Capacity ·/).click();
  await expect(
    page.getByText("claude · tokens, turns and estimated cost"),
  ).toBeVisible();
  await expect(page.getByText("codex · tokens and turns")).toBeVisible();
  await expect(
    page.getByText("agy and copilot · no reported usage"),
  ).toBeVisible();
  expect(
    (await app.read()).plan.filter((d) => d.reason === "Scheduled"),
  ).toHaveLength(1);
});
// Traces to: L2-037
test("L2-037#1 L2-037#3 accepted job ID and queued state follow the submit contract", async ({
  app,
}) => {
  app.contract = true;
  await setup(app);
  const id = (await app.read()).plan[0].item.id;
  const response = await app.write("dispatch", { id });
  const [key, body] = [...app.jobs.entries()][0];
  expect(response.jobs[0].jobId, "Submit must retain jobId").toBe(key);
  expect(response.jobs[0].status).toBe("Queued");
  expect(response.capacity[0].held).toBe(10);
  expect(app.receivedAuth).toBe("Bearer " + app.token);
  expect(key).toMatch(/^[A-Za-z0-9._:-]{1,128}$/);
  expect(JSON.parse(body)).toMatchObject({
    title: expect.stringContaining(id),
    prompt: expect.stringContaining(id),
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
  await expect(
    page.getByRole("button", { name: "Test local connection" }),
  ).toBeVisible();
  await app.click("Test local connection");
  await expect(page.getByText("Connected · Local fixture")).toBeVisible();
  expect(app.jobs.size).toBe(0);
  expect(JSON.stringify(await app.read())).not.toContain(app.token);
});
// Traces to: L2-035, L2-040
test("L2-040#6 L2-035#4 inspect a local result before accepting, with separate metric", async ({
  app,
  page,
}) => {
  await setup(app);
  await app.click("Preview fixture request");
  await app.click("Confirm fixture dispatch");
  await expect(page.getByRole("button", { name: "Refresh job" })).toBeVisible();
  await app.click("Refresh job");
  await expect(page.getByText("Checks passed <b>locally</b>")).toBeVisible();
  await expect(page.getByText("Actual agent · codex")).toBeVisible();
  await expect(page.getByText(/Awaiting review/)).toBeVisible();
  await app.click("Accept evidence");
  await expect(page.getByText("Progress unknown")).toBeVisible();
  await expect(app.input("Check-in")).toBeVisible();
});
test("L2-037#2 refuse oversized dispatch previews before any reservation", async ({
  app,
}) => {
  await setup(app);
  const item = (await app.read()).plan[0].item;
  for (const change of [
    { title: "a".repeat(190) },
    { acceptance: "a".repeat(65536) },
    { acceptance: "é".repeat(30000) },
  ]) {
    const draft = (await app.write("items", { ...item, ...change })).plan.find(
      (d) => d.item.id === item.id,
    ).item;
    const s = await app.write("items", { ...draft, approved: true });
    expect(s.previews.length, "Oversized preview").toBe(0);
    expect(s.plan.find((d) => d.item.id === item.id).reason).toContain(
      "Tutti limits",
    );
    expect(s.capacity[0].held).toBe(0);
    expect(app.jobs.size).toBe(0);
  }
});
