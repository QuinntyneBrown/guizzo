import { spawn } from "node:child_process";
import { once } from "node:events";
import { expect, test as base } from "@playwright/test";
import { startTutti } from "./tutti.mjs";

/** One running Guizzo with its own database and fake Tutti, plus setup through the public API. */
export class Guizzo {
  constructor(page, db) {
    this.page = page;
    this.db = db;
    this.jobs = new Map();
    this.records = new Map();
    this.requests = [];
    this.posts = [];
    this.lastEventIds = [];
    this.log = "";
    this.token = crypto.randomUUID();
  }

  async start() {
    const env = { ...process.env, GUIZZO_DB: this.db, GUIZZO_TIME: this.time };
    // Without the fixture and test token, Guizzo starts as it would for a new owner.
    if (this.fixture !== false) env.GUIZZO_FIXTURE = String(this.server.address().port);
    if (this.fixture !== false && this.envToken !== false) env.GUIZZO_TEST_TOKEN = this.token;
    // Settings from the owner's own shell must never point a test at a real Tutti.
    for (const name of ["TUTTI_TOKEN", "GUIZZO_TUTTI_URL", "GUIZZO_TUTTI_CA"]) delete env[name];
    this.proc = spawn("dotnet", ["api/bin/Debug/net10.0/Guizzo.dll"], { env, stdio: ["ignore", "pipe", "pipe"] });
    let started = "";
    const url = await new Promise((resolve, reject) => {
      const read = (chunk) => {
        this.log += chunk;
        started += chunk;
        const found = started.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
        if (found) resolve(found);
        // With network access on, Guizzo listens everywhere over HTTPS. Tests reach it by name.
        const exposed = started.match(/https:\/\/(?:\[::\]|0\.0\.0\.0):(\d+)/)?.[1];
        if (exposed) resolve("https://localhost:" + exposed);
      };
      this.proc.stdout.on("data", read);
      this.proc.stderr.on("data", read);
      this.proc.once("close", () => reject(Error(started)));
    });
    this.url = url;
    await this.page.goto(url);
  }

  async stop() {
    if (this.proc.exitCode === null && this.proc.signalCode === null) {
      const exit = once(this.proc, "exit");
      this.proc.kill();
      await exit;
    }
  }

  /** Restarts on the same database at another instant. */
  async at(time) {
    await this.stop();
    this.time = time;
    await this.start();
  }

  /** Moves the test clock without a restart. Needs a fixed time set with at(). */
  async advance(seconds) {
    const { now } = await this.state();
    await this.api("POST", "/test/clock", { now: new Date(Date.parse(now) + seconds * 1000).toISOString() });
  }

  open(path) {
    return this.page.goto(this.url + path);
  }

  input(name) {
    return this.page.getByLabel(name, { exact: true });
  }

  click(name) {
    return this.page.getByRole("button", { name, exact: true }).click();
  }

  async api(method, path, data) {
    const response = await this.page.request.fetch(this.url + "/api" + path, {
      method,
      headers: { origin: this.url },
      data,
    });
    const body = await response.json().catch(() => null);
    if (!response.ok())
      throw Error([body?.title, body?.detail, JSON.stringify(body?.errors ?? {})].join(" "));
    return body;
  }

  state() {
    return this.api("GET", "/workspace");
  }

  async addGoal(changes = {}) {
    const goal = {
      title: "Grow readership",
      priority: 1,
      date: "2030-03-04",
      metric: "Readers",
      unit: "people",
      direction: "Increase",
      baseline: 10,
      target: 30,
      ...changes,
    };
    return (await this.api("POST", "/goals", goal)).id;
  }

  async account(provider, label = "Test") {
    const found = (await this.state()).accounts.find((a) => a.provider === provider && a.label === label);
    return found?.id ?? (await this.api("POST", "/accounts", { provider, label })).id;
  }

  async addWindow({ provider = "codex", account = "Test", ...changes } = {}) {
    const window = {
      accountId: await this.account(provider, account),
      label: "short",
      unit: "requests",
      remaining: 12,
      reserve: 2,
      allowance: null,
      renewHours: 0,
      zone: "UTC",
      reset: "2031-01-01T00:00:00Z",
      ...changes,
    };
    return (await this.api("POST", "/windows", window)).id;
  }

  async window(id) {
    return (await this.state()).windows.find((w) => w.id === id);
  }

  async editWindow(id, changes) {
    const { accountId, label, unit, currency, allowance, reserve, zone, renewHours, reset, version } =
      await this.window(id);
    const current = { accountId, label, unit, currency, allowance, reserve, zone, renewHours, reset, version };
    await this.api("PUT", `/windows/${id}`, { ...current, ...changes });
  }

  observe(id, remaining) {
    return this.api("POST", `/windows/${id}/observations`, { remaining });
  }

  async item(id) {
    return (await this.state()).items.find((i) => i.id === id);
  }

  async addItem({ title, estimate = 10, provider = "codex", approve = true, ...changes }) {
    const work = {
      title,
      kind: "code",
      contribution: 3,
      value: 4,
      effort: 2,
      ready: true,
      checks: ["Tests pass"],
      dependencies: [],
      providers: [provider],
      estimates: [{ provider, amount: estimate, unit: "requests" }],
      publish: false,
      ...changes,
    };
    const { id } = await this.api("POST", "/work", work);
    if (approve && work.ready) await this.approve(id);
    return id;
  }

  async editItem(id, changes, { approve = true } = {}) {
    const item = await this.item(id);
    const body = {};
    for (const key of [
      "title", "prompt", "kind", "goalId", "milestoneId", "featureId", "contribution", "value", "effort",
      "ready", "dependencies", "providers", "estimates", "project", "repository", "ref", "timeLimitSeconds",
      "costLimit", "publish", "horizon", "due", "version",
    ])
      body[key] = item[key];
    body.checks = item.checks.map((c) => c.text);
    await this.api("PUT", `/work/${id}`, { ...body, ...changes });
    if (approve) await this.approve(id);
  }

  async approve(id) {
    const { version, approved } = await this.item(id);
    if (!approved) await this.api("POST", `/work/${id}/approval`, { version });
  }

  async prefer(id, mode, until = null) {
    await this.api("PUT", `/work/${id}/preference`, { mode, until });
  }

  async preview(itemId) {
    return this.api("POST", "/dispatch/previews", { itemId });
  }

  async dispatch(itemId) {
    const { id } = await this.preview(itemId);
    return this.api("POST", `/dispatch/${id}/confirm`, {});
  }

  /** Lets the fake job succeed and waits until Guizzo has read it. */
  async finish(dispatchId) {
    this.finished = true;
    await this.api("POST", `/dispatch/${dispatchId}/refresh`, {});
    await expect.poll(async () => (await this.dispatchState(dispatchId)).status).toBe("succeeded");
  }

  async dispatchState(id) {
    return (await this.state()).dispatches.find((d) => d.id === id);
  }

  async placement(itemId) {
    return (await this.state()).plan.placements.find((p) => p.itemId === itemId);
  }

  async scheduled() {
    return (await this.state()).plan.placements.filter((p) => p.scheduled).map((p) => p.title);
  }
}

export const test = base.extend({
  app: async ({ page }, use, info) => {
    const app = new Guizzo(page, info.outputPath("test.db"));
    app.server = await startTutti(app);
    try {
      await app.start();
      await use(app);
    } finally {
      app.server.closeAllConnections();
      app.server.close();
      await app.stop();
    }
  },
});
