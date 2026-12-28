// Traces to: L2-007, L2-008, L2-010, L2-020, L2-022, L2-024, L2-025
import { expect } from "@playwright/test";
import { test } from "../pages/guizzo.mjs";
import { NextPage } from "../pages/next.page.mjs";
import { WhatIfPage } from "../pages/what-if.page.mjs";

/** A priority 1 goal and a confirmed Codex window with 20 usable requests. */
async function base(app, window = {}) {
  const goalId = await app.addGoal();
  const windowId = await app.addWindow({ remaining: 22, ...window });
  const add = (title, changes = {}) => app.addItem({ title, goalId, estimate: 5, ...changes });
  return { goalId, windowId, add };
}

const why = (page) => page.getByRole("region", { name: "Why this comes first" });
const fact = (page, name) =>
  page.locator(".facts div").filter({ has: page.getByText(name, { exact: true }) }).locator("dd");

test("L2-007#1 the eligible item leads the home screen with goal, milestone and provider", async ({ app, page }) => {
  const { goalId } = await base(app);
  const milestone = await app.api("POST", "/milestones", { title: "Discovery", goalId });
  await app.addItem({ title: "Parser", goalId, milestoneId: milestone.id });
  await new NextPage(app).open();
  const first = page.getByRole("main").getByRole("region").first();
  await expect(first).toContainText("Parser");
  await expect(fact(page, "Moves goal")).toContainText("Grow readership");
  await expect(fact(page, "Milestone")).toHaveText("Discovery");
  await expect(fact(page, "Provider")).toHaveText("OpenAI Codex, Test");
});

test("L2-007#2 work blocked only by approval asks for review", async ({ app, page }) => {
  const { add } = await base(app);
  const id = await add("Parser", { approve: false });
  await new NextPage(app).open();
  await expect(page.getByRole("link", { name: "Review and approve" })).toHaveAttribute("href", "/work/" + id);
});

test("L2-008#1 all seven facts are shown and a missing one reads unknown", async ({ app, page }) => {
  const { add } = await base(app, { reset: "2031-01-01T12:00:00Z" });
  await add("Parser");
  await new NextPage(app).open();
  await expect(fact(page, "Moves goal")).toContainText("Grow readership");
  await expect(fact(page, "Milestone")).toHaveText("unknown");
  const main = page.getByRole("main");
  await expect(main).toContainText("Why now:");
  await expect(main).toContainText("Why this provider:");
  await expect(fact(page, "Allocation resets")).toContainText("1 Jan");
  await expect(fact(page, "Usage and confidence")).toContainText("5 requests of short (your estimate)");
  await expect(why(page).getByRole("list", { name: "Alternatives" })).toBeVisible();
  await expect(why(page).getByRole("list", { name: "Blocked" })).toBeVisible();
});

test("L2-008#2 L2-008#3 alternatives and blocked work say what placed them lower", async ({ app, page }) => {
  const { add } = await base(app);
  const second = await app.addGoal({ title: "Second goal", priority: 2 });
  await add("First", { value: 5 });
  await add("Lower value", { value: 4 });
  await add("Lower goal", { goalId: second, value: 5 });
  await add("Unapproved", { approve: false });
  await add("Huge", { estimate: 50 });
  await new NextPage(app).open();
  const alternatives = why(page).getByRole("list", { name: "Alternatives" }).getByRole("listitem");
  await expect(alternatives.filter({ hasText: "Lower value" })).toContainText("Lower by contribution × value");
  await expect(alternatives.filter({ hasText: "Lower goal" })).toContainText("Lower by goal priority");
  const blocked = why(page).getByRole("list", { name: "Blocked" }).getByRole("listitem");
  await expect(blocked.filter({ hasText: "Unapproved" })).toContainText("3. Needs your approval");
  await expect(blocked.filter({ hasText: "Huge" })).toContainText("8. short");
});

test("L2-008#4 L2-022#4 the same state and time give the same text and order", async ({ app, page }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { add } = await base(app);
  await add("Parser");
  await add("Docs");
  const read = async () => {
    const { plan } = await app.state();
    return [plan.placements, plan.explanation];
  };
  const before = await read();
  expect(await read()).toEqual(before);
  await app.at("2027-01-01T00:00:00Z");
  expect(await read()).toEqual(before);
  await page.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", { value: { availability: async () => "available" } }),
  );
  await app.open("/");
  expect(await read()).toEqual(before);
});

test("L2-010#1 every stored change reaches the next action within two seconds", async ({ app, page }) => {
  const { windowId, add } = await base(app);
  const id = await add("Parser", { approve: false });
  await new NextPage(app).open();
  const main = page.getByRole("main");
  const within = (text) => expect(main).toContainText(text, { timeout: 2000 });
  await within("Review and approve");
  await app.approve(id);
  await within("Review and send");
  await app.prefer(id, "decline");
  await within("Set aside");
  await app.prefer(id, "restore");
  await app.editItem(id, { title: "Parser rewrite" });
  await within("Parser rewrite");
  await app.observe(windowId, 1);
  await within("Update your capacity");
  await app.observe(windowId, 22);
  const sent = await app.dispatch(id);
  await app.finish(sent.id);
  await within("Review the evidence for Parser rewrite");
});

test("L2-010#2 passing a reset recalculates with no interaction", async ({ app, page }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { add } = await base(app, { remaining: 2, allowance: 40, renewHours: 5, reset: "2027-01-01T05:00:00Z" });
  const id = await add("Parser");
  expect((await app.placement(id)).scheduled).toBe(false);
  await app.at("2027-01-01T05:00:01Z");
  await new NextPage(app).open();
  await expect(page.getByRole("link", { name: "Review and send" })).toBeVisible();
});

test("L2-010#3 an open screen says what changed and keeps focus", async ({ app, page }) => {
  const { add } = await base(app);
  await add("Parser");
  await new NextPage(app).open();
  const link = page.getByRole("link", { name: "Open item" });
  await link.focus();
  await add("Urgent", { value: 5 });
  await expect(page.getByRole("status", { name: "Updates" })).toContainText("Plan updated. Next: Urgent");
  await expect(page.getByRole("link", { name: "Open item" })).toBeFocused();
});

test("L2-020#1 L2-020#2 the first failed constraint is reported and value never buys alignment", async ({ app }) => {
  const { add } = await base(app);
  const many = await add("Many failures", { contribution: 0, approve: false, estimate: 500 });
  expect((await app.placement(many)).constraint).toBe(1);
  const tempting = await add("Tempting", { contribution: 0, value: 5 });
  expect((await app.placement(tempting)).scheduled).toBe(false);
  expect(await app.scheduled()).toEqual([]);
});

test("L2-020#3 no plan exceeds a window or uses anything unapproved", async ({ app }) => {
  const { goalId, windowId, add } = await base(app);
  const weekly = await app.addWindow({ label: "weekly", remaining: 14 });
  await app.addWindow({ provider: "claude", account: "Other", remaining: 100 });
  const where = { repository: "https://example.invalid/demo", ref: "main" };
  const milestone = await app.api("POST", "/milestones", { title: "Discovery", goalId, ...where });
  await add("One");
  await add("Two");
  await add("Three");
  await add("Elsewhere", { milestoneId: milestone.id, repository: "https://example.invalid/other", ref: "main" });
  const { plan, accounts, items } = await app.state();
  for (const id of [windowId, weekly]) {
    const used = plan.placements.flatMap((p) => p.fits).filter((f) => f.windowId === id);
    const window = await app.window(id);
    expect(used.reduce((sum, f) => sum + f.amount, 0)).toBeLessThanOrEqual(window.balance.available);
  }
  for (const placement of plan.placements.filter((p) => p.scheduled)) {
    const item = items.find((i) => i.id === placement.itemId);
    const account = accounts.find((a) => a.id === placement.accountId);
    expect(item.providers).toContain(placement.provider);
    expect([account.provider, account.confirmed]).toEqual([placement.provider, true]);
    expect(item.title).not.toBe("Elsewhere");
  }
  expect(plan.placements.find((p) => p.title === "Elsewhere").reason).toContain("4. Repository");
});

test("L2-020#4 work needing paid overage is not planned and nothing offers to enable it", async ({ app, page }) => {
  const { add } = await base(app, { remaining: 3, allowance: 100 });
  const id = await add("Parser");
  expect((await app.placement(id)).scheduled).toBe(false);
  for (const path of ["/", "/capacity", "/settings", "/queue", "/work/" + id]) {
    await app.open(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const role of ["button", "checkbox", "link"])
      await expect(page.getByRole(role, { name: /overage|extra usage|pay as you go/i })).toHaveCount(0);
  }
});

test("L2-020#5 a limit above the owner's safety limit is named", async ({ app }) => {
  const { add } = await base(app);
  const slow = await add("Slow", { timeLimitSeconds: 3600 });
  const dear = await add("Dear", { costLimit: 9 });
  await app.api("PUT", "/settings/planning", {
    providers: ["claude", "codex", "agy", "copilot"], concurrency: 1, maxTimeSeconds: 1800, maxCost: 5, freshHours: 24,
  });
  expect((await app.placement(slow)).reason).toContain("Time limit exceeds your safety limit of 1800 seconds");
  expect((await app.placement(dear)).reason).toContain("Cost limit exceeds your safety limit of 5");
});

test("L2-022#2 each ranking key favours one item and is named", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { goalId, add } = await base(app, { remaining: 100 });
  const second = await app.addGoal({ title: "Second goal", priority: 2 });
  await app.addWindow({ provider: "claude", account: "Soon", remaining: 100, reset: "2027-01-02T00:00:00Z" });
  const claude = { providers: ["claude"], estimates: [{ provider: "claude", amount: 5, unit: "requests" }] };
  for (const [key, favoured, other] of [
    ["goal priority", {}, { goalId: second }],
    ["contribution × value", { value: 5 }, { value: 4 }],
    ["deadline", { due: "2030-01-01" }, {}],
    ["allowance at risk", claude, {}],
    ["fit", { estimates: [{ provider: "codex", amount: 6, unit: "requests" }] }, {}],
  ]) {
    const low = await add("Other", { goalId, ...other });
    const high = await add("Favoured", favoured);
    const [first, next] = (await app.state()).plan.placements;
    expect([first.itemId, next.itemId], key).toEqual([high, low]);
    expect(first.decidedBy, key).toBe(key);
    await app.prefer(high, "decline");
    await app.prefer(low, "decline");
  }
  const early = await add("Twin");
  const late = await add("Twin");
  const [first] = (await app.state()).plan.placements;
  expect(first.itemId).toBe([early, late].sort()[0]);
  expect(first.decidedBy).toBe("item ID");
});

test("L2-022#3 goal priority outranks expiring allowance", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { add } = await base(app);
  const second = await app.addGoal({ title: "Second goal", priority: 2 });
  await app.addWindow({ provider: "claude", account: "Soon", remaining: 100, reset: "2027-01-02T00:00:00Z" });
  const first = await add("Priority one");
  await add("Expiring", {
    goalId: second, providers: ["claude"], estimates: [{ provider: "claude", amount: 90, unit: "requests" }],
  });
  expect((await app.state()).plan.placements[0].itemId).toBe(first);
});

test("L2-024#2 applying saves only the listed changes and removes affected approvals", async ({ app }) => {
  const { windowId, add } = await base(app);
  const id = await add("Parser");
  const other = await add("Docs");
  const before = await app.state();
  const plan = new WhatIfPage(app);
  await plan.open();
  await app.input("Work item").selectOption(id);
  await app.input("Effort points").selectOption("5");
  await app.click("Simulate");
  await app.click("Apply these changes");
  await expect.poll(async () => (await app.item(id)).effort).toBe(5);
  expect((await app.item(id)).approved, "effort is not part of the approval").toBe(true);
  expect(await app.item(other)).toEqual(before.items.find((i) => i.id === other));
  expect((await app.window(windowId)).reserve).toBe(2);
  await app.api("POST", "/simulations", { items: [{ id, estimate: 7 }], apply: false });
  expect((await app.item(id)).approved).toBe(true);
  await app.api("POST", "/simulations", { items: [{ id, estimate: 7 }], apply: true });
  expect((await app.item(id)).approved).toBe(false);
});

test("L2-024#3 work that can't finish by its date is listed with the reason", async ({ app, page }) => {
  await app.at("2027-01-01T00:00:00Z");
  const { add } = await base(app, { remaining: 4, reset: "2027-03-01T00:00:00Z" });
  await add("Late", { due: "2027-02-01" });
  await new NextPage(app).open();
  const slipping = page.getByRole("region", { name: "Will slip" });
  await expect(slipping).toContainText("Late");
  await expect(slipping).toContainText("No room until the reset on 2027-03-01");
});

test("L2-024#4 an edit that breaks a constraint is refused by name", async ({ app }) => {
  const { add } = await base(app);
  const first = await add("First", { approve: false });
  const blocked = await add("Blocked", { dependencies: [first], horizon: "Later" });
  await expect(app.api("PUT", `/work/${blocked}/horizon`, { horizon: "Now" })).rejects.toThrow("2. Waiting for First");
  expect((await app.item(blocked)).horizon).toBe("Later");
});

test("L2-025#1 when nothing fits the failures are counted and work is asked for", async ({ app, page }) => {
  const { add } = await base(app);
  await add("Big one", { estimate: 50 });
  await add("Big two", { estimate: 60 });
  await add("Draft", { approve: false });
  await new NextPage(app).open();
  const none = page.getByRole("region", { name: "Nothing fits right now" });
  await expect(none.getByRole("listitem").filter({ hasText: "Not enough known capacity" })).toContainText("2 item(s)");
  await expect(none.getByRole("listitem").filter({ hasText: "Not ready or approved" })).toContainText("1 item(s)");
  await expect(none.getByRole("link", { name: "Prepare work" })).toBeVisible();
});

test("L2-025#2 with only unknown windows the owner is asked for allowances", async ({ app, page }) => {
  const { add } = await base(app, { remaining: null });
  await add("Parser");
  await new NextPage(app).open();
  const none = page.getByRole("region", { name: "Nothing fits right now" });
  await expect(none).toContainText("Enter what each window has left");
  await expect(none.getByRole("link", { name: "Enter allowances" })).toBeVisible();
});
