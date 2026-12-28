// Traces to: L2-067, L2-069, L2-072, L2-073
import { expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { test } from "../pages/guizzo.mjs";
import { installModel } from "../pages/model.mjs";
import { populate, show } from "../pages/screens.mjs";
import { start } from "../pages/start.mjs";
import { verify } from "../../../scripts/structure.mjs";

const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const specs = () => readdirSync("tests/browser/specs").filter((f) => f.endsWith(".spec.mjs"));
const requirements = () => [...read("docs/specs/L2.md").matchAll(/^## (L2-\d{3}):/gm)].map((m) => m[1]);

test("L2-067#1 npm test builds and tests the front end and the API", () => {
  const { scripts } = JSON.parse(read("package.json"));
  expect(scripts.test).toBe('npm run build && node --test "tests/**/*.test.mjs" && playwright test');
  expect(scripts.build).toContain("npm --prefix web run build");
  expect(scripts.build).toContain("dotnet build api");
});

test("L2-067#2 inline markup, styles and utility frameworks fail the checks", () => {
  for (const source of ['@Component({template:"ok"})', '@Component({styles:[""]})'])
    expect(() => verify(source, {}, () => true), source).toThrow();
  expect(() => verify("", { tailwindcss: "4" }, () => true)).toThrow();
  expect(read("tests/structure.test.mjs")).toContain("../scripts/structure.mjs");
});

test("L2-069#1 the suite reaches no real Tutti or provider", async ({ app }) => {
  await app.stop();
  process.env.GUIZZO_TUTTI_URL = "https://real-tutti.invalid:7443";
  try {
    await app.start();
  } finally {
    delete process.env.GUIZZO_TUTTI_URL;
  }
  const { send } = await start(app);
  const sent = await send("Parser");
  expect((await app.dispatchState(sent.id)).destination).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/jobs$/);
  expect(app.jobs.size).toBe(1);
  // The fixture exists only beside a throwaway database.
  expect(read("api/Program.cs")).toContain("testDatabase != null && int.TryParse");
});

test("L2-069#2 the same data and time give the same results, with no retries to hide a difference", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { add } = await start(app);
  await add("Parser", { value: 5 });
  await add("Docs");
  const result = async () =>
    (await app.state()).plan.placements.map((p) => [p.title, p.scheduled, p.reason, p.decidedBy]);
  const first = await result();
  for (let i = 0; i < 3; i++) {
    await app.at("2027-01-01T00:00:00Z");
    expect(await result()).toEqual(first);
  }
  expect(read("playwright.config.mjs")).not.toMatch(/retries:\s*[1-9]/);
});

test("L2-069#3 every contract case has a named test", () => {
  const cases = [...read("docs/integration-contracts.md").matchAll(/^\| (CT-\d\d) \|/gm)].map((m) => m[1]);
  expect(cases).toHaveLength(16);
  const titles = specs()
    .flatMap((f) => [...read("tests/browser/specs/" + f).matchAll(/test\(\s*(["`])((?:(?!\1).)*)\1/g)])
    .map((m) => m[2]);
  for (const id of cases) expect(titles.filter((t) => t.includes(`(${id})`)).length, id).toBeGreaterThan(0);
});

test("L2-069#4 every browser journey uses a page object", () => {
  for (const file of specs()) {
    const source = read("tests/browser/specs/" + file);
    // Product journeys drive Guizzo; the issues viewer is a repository tool with its own fixture.
    if (!source.includes("../pages/guizzo.mjs") || !/\bpage\b/.test(source)) continue;
    expect(source, file).toMatch(/from "\.\.\/pages\/([\w.-]+\.page|screens)\.mjs"/);
  }
});

for (const width of [360, 768, 1280]) {
  test(`L2-072#1 core screens hold up at ${width} px in both themes with reduced motion`, async ({ app, page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 800 });
    const seed = await populate(app);
    const core = [
      "/", "/plan", "/capacity", "/work/" + seed.draft, "/send/" + seed.ready, "/jobs?id=" + seed.running.id,
      "/work/" + seed.done.itemId,
    ];
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const path of core) {
        await show(app, path);
        const name = `${colorScheme} ${path}`;
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
        expect(violations.map((v) => v.id), name).toEqual([]);
      }
    }
  });
}

test("L2-072#3 manual planning and ranking match with the model present and absent", async ({ app, browser }) => {
  const { add } = await start(app);
  await add("First", { value: 3 });
  await add("Second", { value: 5 });
  const result = async (present) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    if (present) await installModel(page);
    else await page.addInitScript(() => Object.defineProperty(window, "LanguageModel", { value: undefined }));
    await page.goto(app.url + "/plan");
    await page.getByRole("button", { name: "Move First down" }).or(page.getByRole("button", { name: "Move Second down" })).and(page.locator(":enabled")).first().click();
    await page.getByRole("button", { name: /^Move .* up$/ }).and(page.locator(":enabled")).first().click();
    await page.goto(app.url + "/");
    const shown = await page.getByRole("region", { name: "Next action" }).getByRole("heading").first().innerText();
    await context.close();
    return [shown, (await app.state()).plan.placements.map((p) => [p.title, p.scheduled, p.reason])];
  };
  expect(await result(false)).toEqual(await result(true));
});

test("L2-073#1 every requirement names what was not exercised live", () => {
  const rows = new Map(
    [...read("docs/verification-gaps.md").matchAll(/^\| (L2-\d{3}) [^|]*\| ([^|]+) \|$/gm)].map((m) => [m[1], m[2].trim()]),
  );
  expect([...rows.keys()]).toEqual(requirements());
  for (const [id, gap] of rows) expect(gap.length, id).toBeGreaterThan(20);
  for (const id of ["L2-038", "L2-043"]) expect(rows.get(id)).toContain("authenticated Tutti");
  expect(rows.get("L2-045")).toContain("Gemini Nano");
  expect(rows.get("L2-011")).toContain("provider accounts");
  expect(rows.get("L2-064")).toContain("Screen readers");
});

test("L2-073#2 versions other than the checked one are recorded with their difference", () => {
  const contracts = read("docs/integration-contracts.md");
  for (const step of ["0.1.245 to 0.1.251", "0.1.251 to 0.1.254", "0.1.254 to 0.1.258"]) expect(contracts).toContain(step);
  expect(read("docs/verification-gaps.md")).toContain("No authenticated request was made at any version");
});
