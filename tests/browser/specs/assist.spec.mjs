// Traces to: L2-045, L2-046, L2-047, L2-048
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { AssistPage } from "../pages/assist.page.mjs";
import { installModel } from "../pages/model.mjs";

const REFINED = { prompt: "Parse every invoice and test it" };

/** A goal and one approved item with its own prompt. */
async function base(app, changes = {}) {
  const goalId = await app.addGoal();
  await app.addWindow();
  const id = await app.addItem({ title: "Parser", goalId, prompt: "Parse invoices", ...changes });
  return { goalId, id };
}

const stored = async (app) => {
  const { items, milestones, goals } = await app.state();
  return { items, milestones, goals };
};

async function refine(app, answer = REFINED) {
  const assist = new AssistPage(app);
  const { id } = await base(app);
  await assist.open(id);
  await expect(app.input("Task")).toHaveValue("prompt");
  await app.page.evaluate((value) => (window.fake.answer = value), answer);
  await assist.draft();
  return { assist, id };
}

for (const [name, availability, reason] of [
  ["no LanguageModel", null, "no on-device model"],
  ["an unavailable model", "unavailable", "can’t run the on-device model"],
  ["a throwing availability()", "throws", "could not say"],
]) {
  test(`L2-045#1 with ${name} the reason is given and planning by hand works (CT-16)`, async ({ app, page }) => {
    if (availability) await installModel(page, { availability });
    else await page.addInitScript(() => Object.defineProperty(window, "LanguageModel", { value: undefined }));
    await base(app);
    const assist = new AssistPage(app);
    await assist.open();
    await expect(assist.main()).toContainText(reason);
    await page.getByRole("link", { name: "Continue by hand" }).click();
    await expect(assist.main()).toContainText("Parser");
    expect(await app.scheduled()).toEqual(["Parser"]);
  });
}

test("L2-045#2 nothing downloads until Download model is clicked", async ({ app, page }) => {
  await installModel(page, { availability: "downloadable" });
  const assist = new AssistPage(app);
  await assist.open();
  await expect(page.getByRole("button", { name: "Download model" })).toBeVisible();
  expect(await assist.ask(() => window.fake.creates)).toEqual([]);
  await app.click("Download model");
  await expect.poll(() => assist.ask(() => window.fake.creates)).toEqual([{ activated: true }]);
});

test("L2-045#3 a download shows labelled progress and can be left", async ({ app, page }) => {
  await installModel(page, { availability: "downloadable" });
  const assist = new AssistPage(app);
  await assist.open();
  await app.click("Download model");
  await assist.ask(() => window.fake.progress(0.42));
  await expect(page.getByRole("progressbar", { name: "Download progress" })).toHaveJSProperty("value", 42);
  await expect(page.getByRole("link", { name: "Continue by hand" })).toBeVisible();
  await app.click("Cancel");
  await expect(assist.main()).toContainText("You stopped waiting for the download.");
});

test("L2-045#4 a failed or cancelled download offers a retry", async ({ app, page }) => {
  await installModel(page, { availability: "downloadable" });
  const assist = new AssistPage(app);
  await assist.open();
  await app.click("Download model");
  await assist.ask(() => window.fake.fail());
  await expect(assist.main()).toContainText("The download failed.");
  await app.click("Retry download");
  await app.click("Cancel");
  await app.click("Retry download");
  await assist.ask(() => window.fake.finish());
  await expect(assist.main()).toContainText("Model ready");
});

test("L2-045#5 on a phone with no model every other feature works", async ({ app, page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "LanguageModel", { value: undefined }));
  await page.setViewportSize({ width: 360, height: 740 });
  const { id } = await base(app);
  for (const path of [
    "/", "/plan", "/capacity", "/jobs", "/goals", "/inbox", "/what-if", "/queue", "/review", "/settings", "/work/" + id,
    "/send/" + id,
  ]) {
    await app.open(path);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
  }
  await page.getByRole("button", { name: "Send to Tutti" }).click();
  await expect(page.getByRole("region", { name: "Sent to Tutti" })).toBeVisible();
});

test("L2-046#1 each task shows its context and passes only that", async ({ app, page }) => {
  await installModel(page, { answer: { notes: ["Note"] } });
  const { goalId } = await base(app);
  await app.api("POST", "/milestones", { title: "Discovery", goalId });
  await app.addItem({ title: "Secret side work", goalId: null, prompt: "Unrelated thing", approve: false });
  const assist = new AssistPage(app);
  await assist.open();
  for (const task of ["milestones", "split", "critique", "prompt"]) {
    await assist.choose(task);
    const boxes = assist.context().getByRole("checkbox");
    const labels = await assist.context().locator("label").allTextContents();
    expect(labels.length, task).toBeGreaterThan(0);
    if (task === "milestones") await assist.context().getByLabel("Milestones: Discovery").uncheck();
    else if ((await boxes.count()) > 1) await boxes.last().uncheck();
    await assist.draft();
    await expect(page.getByRole("button", { name: "Draft on this device" })).toBeEnabled();
    const sent = (await assist.ask(() => window.fake.prompts)).at(-1).split("Context:\n")[1];
    expect(sent, task).not.toContain("Unrelated thing");
    if (task === "milestones") expect(sent).not.toContain("Milestones: Discovery");
    if (task === "milestones") expect(sent).toContain("Grow readership");
    if (task === "prompt") expect(sent).toContain("Parse invoices");
    if (task === "prompt") expect(sent).not.toContain("Tests pass");
  }
});

test("L2-046#2 cancelling a request aborts it and changes nothing", async ({ app, page }) => {
  await installModel(page, { mode: "hang" });
  const { id } = await base(app);
  const before = await stored(app);
  const assist = new AssistPage(app);
  await assist.open(id);
  await assist.draft();
  await app.click("Cancel");
  await expect(assist.main()).toContainText("Cancelled. Nothing changed.");
  expect(await stored(app)).toEqual(before);
});

test("L2-046#3 nothing carries context or output to any server before apply", async ({ app, page }) => {
  await installModel(page, { answer: { prompt: "OUTPUT-MARKER refined" } });
  const { id } = await base(app, { prompt: "CONTEXT-MARKER parse" });
  const assist = new AssistPage(app);
  await assist.open(id);
  await expect(page.getByRole("button", { name: "Draft on this device" })).toBeEnabled();
  const sent = [];
  page.on("request", (r) => sent.push({ method: r.method(), url: r.url(), body: r.postData() ?? "" }));
  await assist.draft();
  await expect(assist.proposal()).toBeVisible();
  await new Promise((resolve) => setTimeout(resolve, 1500));
  expect(sent.filter((r) => r.method !== "GET")).toEqual([]);
  expect(JSON.stringify(sent)).not.toMatch(/MARKER/);
  expect(sent.every((r) => r.url.startsWith(app.url))).toBe(true);
  await app.click("Apply changes");
  await expect.poll(() => sent.some((r) => r.url.endsWith("/api/proposals/apply") && r.body.includes("OUTPUT-MARKER"))).toBe(true);
  expect(app.requests).toEqual([]);
});

test("L2-046#4 a failing or missing model has no stand-in", async ({ app, page }) => {
  await installModel(page, { mode: "quota" });
  const { id } = await base(app);
  const outside = [];
  page.on("request", (r) => !r.url().startsWith(app.url) && outside.push(r.url()));
  const assist = new AssistPage(app);
  await assist.open(id);
  await assist.draft();
  await expect(assist.main()).toContainText("No usable proposal");
  await assist.ask(() => (window.fake.availability = "unavailable"));
  await assist.open(id);
  expect(outside).toEqual([]);
  expect(app.requests).toEqual([]);
});

for (const [name, mode, answer, said] of [
  ["invalid output", "answer", "not json", "didn’t match the expected shape"],
  ["an abort", "abort", REFINED, "didn’t match"],
  ["QuotaExceededError", "quota", REFINED, "too long for the model"],
]) {
  test(`L2-047#1 ${name} keeps the owner's text and offers retry or editing`, async ({ app, page }) => {
    await installModel(page, { mode });
    const before = "Parse invoices";
    const { assist, id } = await refine(app, answer);
    await expect(assist.main()).toContainText(said);
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Edit by hand" })).toBeVisible();
    expect((await app.item(id)).prompt).toBe(before);
  });
}

test("L2-047#2 additions and changes are named in words and can be edited", async ({ app, page }) => {
  await installModel(page);
  const { assist, id } = await refine(app);
  await expect(assist.proposal()).toContainText("Now: Parse invoices");
  await app.input("Changed: prompt").fill("Edited before apply");
  await app.click("Apply changes");
  await expect.poll(async () => (await app.item(id)).prompt).toBe("Edited before apply");
  await assist.choose("milestones");
  await assist.ask(() => (window.fake.answer = { milestones: [{ title: "Discovery" }] }));
  await assist.draft();
  await app.input("Added: milestone 1").fill("Discovery calls");
  await app.click("Apply changes");
  await expect.poll(async () => (await app.state()).milestones.map((m) => m.title)).toEqual(["Discovery calls"]);
});

test("L2-047#3 rejecting a proposal changes nothing", async ({ app, page }) => {
  await installModel(page, { answer: REFINED });
  const { id } = await base(app);
  const before = await stored(app);
  const assist = new AssistPage(app);
  await assist.open(id);
  await assist.draft();
  await app.click("Reject");
  await expect(assist.proposal()).toHaveCount(0);
  expect(await stored(app)).toEqual(before);
});

test("L2-047#5 applied text removes approval, and invalid fields are refused", async ({ app, page }) => {
  await installModel(page);
  const { assist, id } = await refine(app);
  await app.input("Changed: prompt").fill("x".repeat(65537));
  await app.click("Apply changes");
  await expect(assist.proposal().getByRole("alert")).not.toBeEmpty();
  expect((await app.item(id)).approved).toBe(true);
  await app.input("Changed: prompt").fill("Bounded prompt");
  await app.click("Apply changes");
  await expect.poll(async () => (await app.item(id)).approved).toBe(false);
  await expect(
    app.api("POST", "/proposals/apply", { edits: [{ itemId: id, dependencies: [id] }] }),
  ).rejects.toThrow("not valid");
  await expect(
    app.api("POST", "/proposals/apply", { edits: [{ itemId: id, title: "" }] }),
  ).rejects.toThrow("title");
});

test("L2-048#2 the plan is the same with the model present, absent or removed", async ({ app, page }) => {
  await app.at("2027-01-01T00:00:00Z");
  await installModel(page);
  await base(app);
  const plan = async () => (await app.state()).plan.placements;
  await app.open("/assist");
  const present = await plan();
  await page.evaluate(() => Object.defineProperty(window, "LanguageModel", { value: undefined, configurable: true }));
  const removed = await plan();
  await page.addInitScript(() => Object.defineProperty(window, "LanguageModel", { value: undefined }));
  await app.open("/");
  expect([removed, await plan()]).toEqual([present, present]);
});
