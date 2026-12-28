// Traces to: L2-036, L2-052
import { expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "../pages/guizzo.mjs";
import { startTutti } from "../pages/tutti.mjs";
import { authority, certificate } from "../pages/certificates.mjs";
import { SettingsPage } from "../pages/settings.page.mjs";
import { SendPage } from "../pages/send.page.mjs";

/** A fake Tutti behind TLS with the given certificate. */
async function secure(app, tls) {
  const server = await startTutti(app, tls);
  return { server, port: server.address().port, close: () => (server.closeAllConnections(), server.close()) };
}

test("L2-036#1 the connection test names the client, or the failure and its remedy", async ({ app, page }, info) => {
  const ours = authority(info.outputPath("tls"));
  const tutti = await secure(app, certificate(ours));
  const settings = new SettingsPage(app);
  await settings.open();
  await settings.connect(`https://localhost:${tutti.port}`, ours.pem);
  await expect(page.getByText("Connected as client “Local fixture”.")).toBeVisible();
  expect(app.requests).toEqual(["GET /api/client"]);
  tutti.close();
  await app.click("Test connection");
  await expect(settings.connection().getByRole("alert").first()).toContainText("could not be reached");
  await expect(settings.connection().getByRole("alert").first()).toContainText("Check that Tutti is running");
});

test("L2-036#2 an untrusted, expired or wrong-host certificate receives nothing", async ({ app, page }, info) => {
  const ours = authority(info.outputPath("tls"));
  const settings = new SettingsPage(app);
  for (const [name, tls, host, trusted] of [
    ["untrusted", certificate(ours), "localhost", ""],
    ["expired", certificate(ours, { expired: true }), "localhost", ours.pem],
    ["wrong host", certificate(ours), "127.0.0.1", ours.pem],
  ]) {
    const tutti = await secure(app, tls);
    await settings.open();
    await settings.connect(`https://${host}:${tutti.port}`, trusted);
    await expect(settings.connection().getByRole("alert").first(), name).toContainText("certificate");
    tutti.close();
  }
  expect(app.requests).toEqual([]);
  await expect(page.getByRole("checkbox", { name: /certificate|validat|verif|insecure/i })).toHaveCount(0);
  await expect(app.api("PUT", "/settings/connection", { address: "", skipValidation: true })).rejects.toThrow("not valid");
  await expect(app.api("PUT", "/settings/connection", { address: "http://tutti.invalid" })).rejects.toThrow("HTTPS");
});

test("L2-036#3 a missing revocation list is tolerated for the configured authority alone", async ({
  app,
  page,
}, info) => {
  const ours = authority(info.outputPath("tls"));
  const other = authority(info.outputPath("tls"), "other");
  const tutti = await secure(app, certificate(ours));
  const settings = new SettingsPage(app);
  await settings.open();
  await settings.connect(`https://localhost:${tutti.port}`, other.pem);
  await expect(settings.connection().getByRole("alert").first()).toContainText("certificate");
  expect(app.requests).toEqual([]);
  await settings.connect(`https://localhost:${tutti.port}`, ours.pem);
  await expect(page.getByText("Connected as client “Local fixture”.")).toBeVisible();
  tutti.close();
});

test("L2-036#4 without a token or address planning works and sending is not configured", async ({ app, page }) => {
  await app.stop();
  app.fixture = false;
  await app.start();
  const goalId = await app.addGoal();
  await app.addWindow();
  const id = await app.addItem({ title: "Parser", goalId });
  expect(await app.scheduled()).toEqual(["Parser"]);
  await new SettingsPage(app).open();
  await expect(page.getByText("Not configured. Planning works; sending is off.")).toBeVisible();
  const send = new SendPage(app);
  await send.open(id);
  await expect(page.getByText("Tutti isn’t connected. You can plan, but not send.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to Tutti" })).toBeDisabled();
  expect(app.requests).toEqual([]);
});

test("L2-036#5 only the listed routes are called and tutti is never run", async ({ app }) => {
  const goalId = await app.addGoal();
  await app.addWindow();
  const id = await app.addItem({ title: "Parser", goalId });
  await app.api("POST", "/connection/test", {});
  await app.api("GET", "/workflows");
  const sent = await app.dispatch(id);
  await app.finish(sent.id);
  const allowed = [
    /^GET \/api\/client(\/workflows(\/[^/]+(\/runs(\/[^/]+)?)?)?)?$/,
    /^POST \/api\/client\/workflows\/[^/]+\/runs$/,
    /^(GET|POST) \/api\/jobs$/,
    /^GET \/api\/jobs\/[0-9a-f-]+(\/(events|artifacts|output))?$/,
    /^POST \/api\/jobs\/[0-9a-f-]+\/cancel$/,
  ];
  expect(app.requests.filter((r) => !allowed.some((a) => a.test(r)))).toEqual([]);
  expect(app.requests).toContain("POST /api/jobs");
  const sources = readdirSync("api", { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".cs") && !/^(bin|obj)/.test(f));
  expect(sources.length).toBeGreaterThan(10);
  for (const file of sources)
    expect(readFileSync("api/" + file, "utf8"), file).not.toMatch(/Process\.Start|ProcessStartInfo|System\.Diagnostics\.Process/);
});

test("L2-052#1 the token never reaches the browser, the database, logs, prompts or a model", async ({
  app,
  page,
}) => {
  await page.addInitScript(() => {
    window.modelSaw = [];
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async (text) => (window.modelSaw.push(text), JSON.stringify({ prompt: "Test" })),
          destroy() {},
        }),
      },
    });
  });
  const seen = [];
  page.on("request", (r) => seen.push(r.url() + (r.postData() ?? "")));
  page.on("response", async (r) => seen.push(await r.text().catch(() => "")));
  page.on("console", (m) => seen.push(m.text()));
  app.token = "secret-token-" + crypto.randomUUID();
  const settings = new SettingsPage(app);
  await settings.open();
  await settings.setToken(app.token);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  seen.length = 0;
  await app.click("Test connection");
  await expect(page.getByText("Connected as client “Local fixture”.")).toBeVisible();
  const goalId = await app.addGoal();
  await app.addWindow();
  const id = await app.addItem({ title: "Parser", goalId });
  await app.open("/assist?item=" + id);
  await app.click("Draft on this device");
  await expect.poll(() => page.evaluate(() => window.modelSaw.length)).toBe(1);
  const modelSaw = await page.evaluate(() => window.modelSaw);
  await app.approve(id);
  const sent = await app.dispatch(id);
  await app.finish(sent.id);
  expect(app.receivedAuth).toBe("Bearer " + app.token);
  for (const path of ["/", "/settings", "/jobs?id=" + sent.id, "/work/" + id, "/send/" + id]) {
    await app.open(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    seen.push(await page.content());
  }
  await app.stop();
  const stored = [app.db, app.db + "-wal"].filter((f) => existsSync(f)).map((f) => readFileSync(f, "latin1"));
  for (const [place, texts] of [
    ["browser", seen],
    ["database", stored],
    ["logs", [app.log]],
    ["prompts", [...app.jobs.values()]],
    ["model", modelSaw],
  ]) {
    expect(texts.length, place).toBeGreaterThan(0);
    for (const text of texts) expect(text.includes(app.token), place).toBe(false);
  }
});

test("L2-052#2 settings say only that a token is set, and replace or remove it", async ({ app, page }) => {
  await app.stop();
  app.envToken = false;
  await app.start();
  const settings = new SettingsPage(app);
  await settings.open();
  await expect(settings.connection()).toContainText("Not set");
  await settings.setToken("first-secret-value");
  await expect(settings.connection()).toContainText("Token set");
  await settings.connection().getByRole("button", { name: "Replace token" }).click();
  await expect(app.input("New client token")).toHaveValue("");
  await expect(app.input("New client token")).toHaveAttribute("type", "password");
  await app.input("New client token").fill(app.token);
  await app.click("Save token");
  await app.click("Test connection");
  await expect(page.getByText("Connected as client “Local fixture”.")).toBeVisible();
  await page.reload();
  expect(await page.content()).not.toContain(app.token);
  await settings.removeToken();
  await expect(settings.connection()).toContainText("Not set");
  expect((await app.state()).connection.tokenSet).toBe(false);
});

test("L2-052#3 the repository and sample data hold no credential", async ({ app }) => {
  const credential =
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-[A-Za-z0-9_-]{24,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bAKIA[0-9A-Z]{16}\b|Bearer [A-Za-z0-9._~+/-]{24,}/;
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
  expect(files.length).toBeGreaterThan(100);
  const found = files.filter((f) => existsSync(f) && credential.test(readFileSync(f, "utf8")));
  expect(found).toEqual([]);
  await app.api("POST", "/sample", {});
  expect(JSON.stringify(await app.state())).not.toMatch(credential);
});
