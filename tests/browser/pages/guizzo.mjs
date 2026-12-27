import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test as base } from "@playwright/test";

export class Guizzo {
  constructor(page, db) {
    this.page = page;
    this.db = db;
  }
  async start() {
    this.proc = spawn("dotnet", ["api/bin/Debug/net10.0/Guizzo.dll"], {
      env: {
        ...process.env,
        GUIZZO_DB: this.db,
        GUIZZO_TEST_TOKEN: this.token,
        GUIZZO_FIXTURE: String(this.server.address().port),
        GUIZZO_TIME: this.time,
      },
      stdio: ["ignore", "pipe", "inherit"],
    });
    let logs = "";
    for await (const chunk of this.proc.stdout.iterator({
      destroyOnReturn: false,
    })) {
      logs += chunk;
      const url = logs.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (url) {
        this.proc.stdout.resume();
        await this.page.goto(url);
        return;
      }
    }
    throw Error(logs);
  }
  async stop() {
    if (this.proc.exitCode === null) {
      const exit = once(this.proc, "exit");
      this.proc.kill();
      await exit;
    }
  }
  async read() {
    return (await this.page.request.get(this.page.url() + "api")).json();
  }
  async write(path, data) {
    const url = this.page.url();
    const state = await this.read();
    const r = await this.page.request.post(
      url + "api/" + path + "/" + state.revision,
      { headers: { Origin: new URL(url).origin }, data },
    );
    if (!r.ok()) throw Error(await r.text());
    return r.json();
  }
  input(name) {
    return this.page.getByLabel(name, { exact: true });
  }
  click(name) {
    return this.page.getByRole("button", { name, exact: true }).click();
  }
  async goal() {
    for (const [name, value] of Object.entries({
      "Goal title": "Grow readership",
      Metric: "Readers",
      Unit: "people",
      Baseline: "10",
      Target: "30",
      "Target date": "2030-03-04",
    }))
      await this.input(name).fill(value);
    await this.click("Save goal");
  }
}
export const test = base.extend({
  app: async ({ page }, use, info) => {
    const app = new Guizzo(page, info.outputPath("test.db"));
    app.jobs = new Map();
    app.token = crypto.randomUUID();
    app.server = createServer(async (req, res) => {
      if (
        req.url === "/api/client" &&
        req.method === "GET" &&
        req.headers.authorization === "Bearer " + app.token
      ) {
        res
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify({ id: "test", name: "Local fixture" }));
        return;
      }
      const jobId = req.url.split("/").at(-1);
      if (
        req.url === "/api/jobs/" + jobId &&
        req.method === "GET" &&
        app.jobs.has(jobId) &&
        req.headers.authorization === "Bearer " + app.token
      ) {
        res
          .writeHead(200, { "Content-Type": "application/json" })
          .end(
            JSON.stringify({
              jobId,
              status: "Succeeded",
              run: { agent: "codex" },
              result: { summary: "Checks passed <b>locally</b>" },
            }),
          );
        return;
      }
      const key = req.headers["idempotency-key"];
      let body = "";
      for await (const part of req) body += part;
      if (req.url != "/api/jobs" || req.method !== "POST" || !key) {
        res.writeHead(400).end();
        return;
      }
      if (app.jobs.has(key) && app.jobs.get(key) !== body) {
        res.writeHead(422).end();
        return;
      }
      app.receivedAuth = req.headers.authorization;
      if (app.receivedAuth !== "Bearer " + app.token) {
        res.writeHead(401).end();
        return;
      }
      app.jobs.set(key, body);
      if (app.outage) {
        res.writeHead(503).end();
        return;
      }
      res
        .writeHead(202, { "Content-Type": "application/json" })
        .end(
          JSON.stringify({
            jobId: key,
            status: app.contract ? "Queued" : "Running",
            deduplicated: false,
          }),
        );
    }).listen(0, "127.0.0.1");
    await once(app.server, "listening");
    try {
      await app.start();
      await use(app);
    } finally {
      app.server.close();
      await app.stop();
    }
  },
});
