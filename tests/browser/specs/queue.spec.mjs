// Traces to: L2-032, L2-043
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { QueuePage } from "../pages/queue.page.mjs";
import { START, start } from "../pages/start.mjs";

const settle = () => new Promise((resolve) => setTimeout(resolve, 1500));
const limits = (changes = {}) => ({
  enabled: true, providers: ["codex"], repositories: [], maxJobs: 5, maxAmount: 50, concurrency: 1,
  expires: "2027-02-01T00:00:00Z", ...changes,
});
const enable = (app, changes) => app.api("PUT", "/queue", limits(changes));
const titles = (app) => app.posts.map((p) => JSON.parse(p.body).title.replace(/^\[[^\]]+\] /, ""));
const posts = (app, path) => app.requests.filter((r) => r.startsWith("POST") && r.includes(path)).length;
const queue = async (app) => (await app.state()).settings.queue;
const WORKFLOW = { id: "wf-1", title: "Nightly checks", parameters: [{ name: "branch", required: true }] };

test("L2-032#1 the queue cannot be turned on with a limit missing", async ({ app, page }) => {
  await start(app);
  for (const name of ["providers", "repositories", "maxJobs", "maxAmount", "concurrency", "expires"]) {
    const body = limits();
    delete body[name];
    await expect(app.api("PUT", "/queue", body), name).rejects.toThrow(name);
  }
  const screen = new QueuePage(app);
  await screen.open();
  await screen.turnOn();
  await screen.dialog().getByRole("button", { name: "Turn on queue" }).click();
  await expect(screen.dialog()).toContainText("Choose the allowed providers.");
  await expect(screen.dialog()).toContainText("Enter the maximum number of jobs.");
  expect((await queue(app)).enabled).toBe(false);
});

test("L2-032#2 freed capacity sends only approved eligible work, in rank order", async ({ app }) => {
  const { add } = await start(app);
  await add("Second", { value: 3 });
  await add("First", { value: 5 });
  await add("Unapproved", { value: 5, approve: false });
  await add("Too big", { value: 5, estimate: 500 });
  await enable(app);
  await expect.poll(() => app.posts.length).toBe(1);
  await settle();
  expect(titles(app)).toEqual(["First"]);
  app.finished = true;
  await expect.poll(() => app.posts.length).toBe(2);
  await settle();
  expect(titles(app)).toEqual(["First", "Second"]);
});

test("L2-032#3 a reached limit or an expiry sends nothing more and says why", async ({ app, page }) => {
  const { add } = await start(app);
  await add("First", { value: 5 });
  await add("Second");
  await enable(app, { maxJobs: 1, concurrency: 5 });
  const screen = new QueuePage(app);
  await screen.open();
  await expect(screen.queue()).toContainText("The limit of 1 job(s) is reached.");
  await enable(app, { maxAmount: 1, concurrency: 5 });
  await expect(screen.queue()).toContainText("The limit of 1 per window is reached.");
  await enable(app, { concurrency: 5, expires: "2027-01-01T00:00:30Z", maxAmount: 1 });
  await app.advance(60);
  await expect(screen.queue()).toContainText("The queue has expired.");
  await settle();
  expect(app.posts).toHaveLength(1);
});

test("L2-032#4 a stopped queue or a removed approval sends nothing", async ({ app }) => {
  const { add } = await start(app);
  const id = await add("Parser");
  await app.api("DELETE", `/work/${id}/approval`);
  await enable(app);
  await settle();
  expect(app.posts).toEqual([]);
  await app.api("POST", "/dispatch/stop", { stopped: true });
  await app.approve(id);
  await settle();
  expect(app.posts).toEqual([]);
  await app.api("POST", "/dispatch/stop", { stopped: false });
  await expect.poll(() => app.posts.length).toBe(1);
});

test("L2-032#5 the queue never starts a saved workflow", async ({ app }) => {
  app.workflows = [WORKFLOW];
  const { add } = await start(app);
  await add("Parser");
  await app.api("GET", "/workflows");
  await enable(app);
  await expect.poll(() => app.posts.length).toBe(1);
  await settle();
  expect(posts(app, "/workflows/")).toBe(0);
});

test("L2-043#1 starting a workflow states the unknowns and needs acceptance", async ({ app, page }) => {
  app.workflows = [WORKFLOW];
  await start(app);
  const screen = new QueuePage(app);
  await screen.open();
  await screen.review(WORKFLOW.title);
  await expect(screen.dialog()).toContainText("provider and usage will be unknown");
  await expect(screen.dialog()).toContainText("can’t stop or approve it");
  await app.input("branch").fill("main");
  const confirm = screen.dialog().getByRole("button", { name: "Start workflow" });
  await expect(confirm).toBeDisabled();
  await expect(
    app.api("POST", "/workflows/wf-1/start", { parameters: { branch: "main" }, accepted: false }),
  ).rejects.toThrow("Accept that provider and usage are unknown");
  expect(posts(app, "/workflows/")).toBe(0);
  await screen.dialog().getByLabel("I accept that the provider and usage will be unknown").check();
  await screen.dialog().getByLabel("I accept that Guizzo can’t stop or approve it").check();
  await confirm.click();
  await expect.poll(() => posts(app, "/workflows/")).toBe(1);
});

test("L2-043#2 L2-043#3 a run shows steps, unknown usage, no controls, and where to continue (CT-14)", async ({ app, page }) => {
  app.workflows = [WORKFLOW];
  app.workflowRun = { status: "Running", steps: [{ step: 1, title: "Build", kind: "job", status: "Succeeded" }] };
  await start(app);
  await app.api("POST", "/workflows/wf-1/start", { parameters: { branch: "main" }, accepted: true });
  const screen = new QueuePage(app);
  await screen.open();
  const run = page.getByRole("region", { name: WORKFLOW.title, exact: true });
  await expect(run).toContainText("Running");
  await expect(run.getByRole("listitem").filter({ hasText: "Build" })).toContainText("Succeeded");
  await expect(run.getByRole("definition").filter({ hasText: "unknown" })).toHaveCount(2);
  await expect(run.getByRole("button")).toHaveCount(0);
  app.workflowRun = { status: "Paused", steps: [{ step: 1, title: "Build", kind: "approval", status: "Paused" }] };
  await expect(run).toContainText("Continue this run in Tutti.", { timeout: 10000 });
  await expect(run.getByRole("button")).toHaveCount(0);
});

test("L2-043#4 provider-bound work goes as a job, never as a workflow", async ({ app }) => {
  app.workflows = [WORKFLOW];
  const { send } = await start(app);
  await send("Parser");
  expect(posts(app, "/api/jobs")).toBe(1);
  expect(posts(app, "/workflows/")).toBe(0);
});
