// A stand-in for Tutti on loopback. It speaks only the client routes Guizzo uses.
import { createServer } from "node:http";
import { createServer as createSecureServer } from "node:https";
import { once } from "node:events";
import { randomUUID } from "node:crypto";

export async function startTutti(app, certificate) {
  const handle = async (req, res) => {
    const send = (status, body) =>
      res.writeHead(status, { "Content-Type": "application/json" }).end(body === undefined ? "" : JSON.stringify(body));
    const authorised = req.headers.authorization === "Bearer " + app.token;
    const url = new URL(req.url, "http://127.0.0.1");
    const path = url.pathname;
    app.requests.push(req.method + " " + path);
    // An injected answer for matching calls. "after" lets the job exist before the answer is lost.
    const fault = app.fault?.on.test(req.method + " " + path) ? app.fault : null;
    const injected = () =>
      fault.drop
        ? req.socket.destroy()
        : res.writeHead(fault.status, { "Content-Type": "application/json", ...fault.headers }).end(JSON.stringify(fault.body ?? {}));

    if (req.method === "POST" && path === "/api/jobs") {
      const key = req.headers["idempotency-key"];
      let body = "";
      for await (const part of req) body += part;
      app.posts.push({ key, body });
      if (!key) return send(400);
      app.receivedAuth = req.headers.authorization;
      if (!authorised) return send(401);
      if (app.jobs.has(key) && app.jobs.get(key) !== body) return send(422);
      if (fault && !fault.after) return injected();
      // Tutti answers with an identical job that is already active (CT-04).
      if (app.identical) return send(202, { jobId: app.identical, status: "Running", deduplicated: true });
      const known = app.jobs.has(key);
      if (!known) app.records.set(key, { jobId: randomUUID(), title: JSON.parse(body).title });
      app.jobs.set(key, body);
      // The job exists even when the answer is lost.
      if (app.delay) await new Promise((resolve) => setTimeout(resolve, app.delay));
      if (fault) return injected();
      if (app.outage) return send(503);
      return send(202, {
        jobId: app.records.get(key).jobId,
        status: app.contract ? "Queued" : "Running",
        deduplicated: known,
      });
    }

    if (!authorised) return send(401);
    if (fault) return injected();
    if (req.method === "GET" && path === "/api/client") return send(200, { id: "test", name: "Local fixture" });
    if (req.method === "GET" && path === "/api/client/workflows") return send(200, app.workflows ?? []);
    if (req.method === "POST" && /^\/api\/client\/workflows\/[^/]+\/runs$/.test(path))
      return send(202, { runId: "11111111-2222-3333-4444-555555555555", status: "Running" });
    if (req.method === "GET" && path.startsWith("/api/client/runs/") && app.workflowRun)
      return send(200, { id: path.split("/").pop(), finished: false, ...app.workflowRun });
    const records = [...app.records.values()];
    if (req.method === "POST" && path.endsWith("/cancel")) {
      app.cancelled = true;
      return send(202, {});
    }
    if (req.method === "GET" && path === "/api/jobs")
      return send(200, { items: records.filter((r) => r.title.includes(url.searchParams.get("q") ?? "")) });
    const [, jobId, part] = path.match(/^\/api\/jobs\/([^/]+)(?:\/(\w+))?$/) ?? [];
    if (!records.some((r) => r.jobId === jobId)) return send(404);
    const status = app.status ?? (app.finished ? "Succeeded" : app.contract ? "Queued" : "Running");
    if (req.method === "GET" && !part)
      return send(200, {
        jobId,
        status,
        cancelRequested: Boolean(app.cancelled && app.cancelRequested),
        run: app.run === null ? undefined : { agent: "codex", ...app.run },
        waiting: app.waiting ?? null,
        result: app.finished ? { summary: app.summary ?? "Checks passed <b>locally</b>" } : null,
      });
    if (req.method === "GET" && part === "events" && req.headers.accept?.includes("text/event-stream")) {
      if (!app.stream) return send(404);
      app.lastEventIds.push(req.headers["last-event-id"] ?? null);
      return res.writeHead(200, { "Content-Type": "text/event-stream" }).end(app.stream(req.headers["last-event-id"]));
    }
    if (req.method === "GET" && part === "events" && (app.finished || app.events)) return send(200, app.events ?? []);
    if (req.method === "GET" && part === "artifacts") return send(200, app.artifacts ?? []);
    if (req.method === "GET" && part === "output") return app.output === null ? send(404) : send(200, app.output ?? []);
    send(404);
  };
  const server = certificate ? createSecureServer(certificate, handle) : createServer(handle);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}
