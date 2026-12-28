// Traces to: L2-053, L2-054, L2-068
import { expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "../pages/guizzo.mjs";
import { PlanPage } from "../pages/plan.page.mjs";
import { SettingsPage } from "../pages/settings.page.mjs";
import { start } from "../pages/start.mjs";

const sources = () =>
  readdirSync("api", { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".cs") && !/^(bin|obj)/.test(f));

test("L2-053#3 query syntax in search and filter text is only data", async ({ app, page }) => {
  const title = `'; DROP TABLE Items; -- %_* OR 1=1`;
  await app.api("POST", "/ideas", { title });
  await app.api("GET", "/review?week=" + encodeURIComponent(title));
  const plan = new PlanPage(app);
  await plan.open();
  await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
  expect((await app.state()).items.map((i) => i.title)).toEqual([title]);
  const raw = sources().filter((f) => /FromSql|ExecuteSqlRaw\(\s*\$/.test(readFileSync("api/" + f, "utf8")));
  expect(raw).toEqual([]);
});

test("L2-054#1 owner data goes nowhere but the configured Tutti", async ({ app, page }) => {
  const { send } = await start(app);
  const elsewhere = [];
  page.on("request", (r) => !r.url().startsWith(app.url) && elsewhere.push(r.url()));
  const sent = await send("Parser");
  await app.finish(sent.id);
  for (const path of ["/", "/plan", "/capacity", "/jobs", "/goals", "/inbox", "/what-if", "/queue", "/assist", "/review", "/settings"]) {
    await app.open(path);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
  }
  expect(elsewhere).toEqual([]);
  // The server's only outgoing client is the Tutti one, and the data reached it.
  const clients = sources().filter((f) => /new HttpClient|HttpClientFactory|TcpClient|SmtpClient|new Socket\(/.test(readFileSync("api/" + f, "utf8")));
  expect(clients.map((f) => f.replaceAll("\\", "/"))).toEqual(["Features/Execution/Tutti.cs"]);
  expect([...app.jobs.values()].join()).toContain("Parser");
});

test("L2-054#3 logs and error reports carry identifiers, not prompt text", async ({ app, page }) => {
  const { send } = await start(app);
  const secret = "PROMPT-MARKER never log this";
  app.fault = { on: /^POST \/api\/jobs$/, status: 400, body: { detail: "Refused" } };
  await send("Parser", { prompt: secret });
  app.fault = { on: /^POST \/api\/jobs$/, drop: true };
  await send("Docs", { prompt: secret });
  const bad = await page.request.post(app.url + "/api/ideas", {
    headers: { origin: app.url, "content-type": "application/json" },
    data: `{"title":"${secret}",`,
  });
  expect(await bad.text()).not.toContain("PROMPT-MARKER");
  await app.api("POST", "/test/fail-pass", {});
  await expect.poll(() => app.log).toMatch(/Planner pass \w+ failed/);
  expect(app.log).not.toContain("PROMPT-MARKER");
});

test("L2-068#1 the quick start runs Guizzo with no token and no model", async ({ app, page }) => {
  const readme = readFileSync("README.md", "utf8");
  const quick = readme.slice(readme.indexOf("### Quick start"), readme.indexOf("### Optional local Tutti"));
  for (const line of ["Node 22.13+", ".NET 10 SDK", "npm ci", "npm --prefix web ci", "npm start", "http://127.0.0.1:5168", "No Tutti token or model is required."])
    expect(quick.replace(/\s+/g, " ")).toContain(line);
  const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts;
  expect(scripts.start).toContain("npm run build");
  expect(readFileSync("api/Program.cs", "utf8")).toContain("5168");
  await app.stop();
  app.fixture = false;
  await page.addInitScript(() => Object.defineProperty(window, "LanguageModel", { value: undefined }));
  await app.start();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect((await app.state()).connection.configured).toBe(false);
});

test("L2-068#5 removing sample data removes only sample records", async ({ app, page }) => {
  await app.api("POST", "/sample", {});
  const goalId = await app.addGoal({ title: "My goal", priority: 2 });
  await app.addWindow({ account: "Mine" });
  const id = await app.addItem({ title: "My work", goalId });
  const before = await app.state();
  await new SettingsPage(app).open();
  await app.click("Remove sample data");
  const dialog = page.getByRole("dialog");
  if (await dialog.count()) await dialog.getByRole("button", { name: "Remove sample data" }).click();
  await expect.poll(async () => (await app.state()).sample).toBe(false);
  const after = await app.state();
  expect(after.goals.map((g) => g.title)).toEqual(["My goal"]);
  expect(after.items).toEqual(before.items.filter((i) => i.id === id));
  expect(after.accounts).toEqual(before.accounts.filter((a) => !a.sample));
  expect(after.windows.map((w) => w.label)).toEqual(before.windows.filter((w) => !w.sample).map((w) => w.label));
});
