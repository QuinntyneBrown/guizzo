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

    if (req.method === "POST" && path === "/api/jobs") {
      const key = req.headers["idempotency-key"];
      let body = "";
      for await (const part of req) body += part;
      if (!key) return send(400);
      app.receivedAuth = req.headers.authorization;
      if (!authorised) return send(401);
      if (app.jobs.has(key) && app.jobs.get(key) !== body) return send(422);
      const known = app.jobs.has(key);
      if (!known) app.records.set(key, { jobId: randomUUID(), title: JSON.parse(body).title });
      app.jobs.set(key, body);
      // The job exists even when the answer is lost.
      if (app.outage) return send(503);
      return send(202, {
        jobId: app.records.get(key).jobId,
        status: app.contract ? "Queued" : "Running",
        deduplicated: known,
      });
    }

    if (!authorised) return send(401);
    if (req.method === "GET" && path === "/api/client") return send(200, { id: "test", name: "Local fixture" });
    if (req.method === "GET" && path === "/api/client/workflows") return send(200, []);
    const records = [...app.records.values()];
    if (req.method === "GET" && path === "/api/jobs")
      return send(200, { items: records.filter((r) => r.title.includes(url.searchParams.get("q") ?? "")) });
    const [, jobId, part] = path.match(/^\/api\/jobs\/([^/]+)(?:\/(\w+))?$/) ?? [];
    if (!records.some((r) => r.jobId === jobId)) return send(404);
    const status = app.finished ? "Succeeded" : app.contract ? "Queued" : "Running";
    if (req.method === "GET" && !part)
      return send(200, {
        jobId,
        status,
        run: { agent: "codex", ...app.run },
        waiting: app.waiting ?? null,
        result: app.finished ? { summary: "Checks passed <b>locally</b>" } : null,
      });
    if (req.method === "GET" && part === "events" && app.finished) return send(200, []);
    if (req.method === "GET" && part === "artifacts") return send(200, []);
    if (req.method === "GET" && part === "output") return send(200, []);
    send(404);
  };
  const server = certificate ? createSecureServer(certificate, handle) : createServer(handle);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}
