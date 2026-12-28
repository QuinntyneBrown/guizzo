// Traces to: L2-013, L2-014, L2-015, L2-019
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
import { CapacityPage } from "../pages/capacity.page.mjs";

test("L2-014#1 L2-014#4 L2-015#1 L2-015#3 L2-019#1 L2-019#3 retain corrections and expire observations", async ({
  app,
  page,
}) => {
  const capacity = new CapacityPage(app);
  await app.at("2027-01-01T00:00:00Z");
  const id = await app.addWindow({
    provider: "claude",
    account: "Example",
    label: "weekly",
    remaining: 40,
    reset: "2027-01-07T00:00:00Z",
  });
  await app.observe(id, 12);
  const current = await app.window(id);
  expect(current.observations.map((o) => o.amount)).toEqual([12, 40]);
  expect(current.observations[1].at).toContain("2027-01-01");
  await capacity.open();
  await expect(page.getByText(/10 requests available/)).toBeVisible();
  await app.at("2027-01-02T01:00:00Z");
  await capacity.open();
  const window = capacity.window("Example", "weekly");
  await expect(window).toContainText("Stale");
  await expect(window).toContainText("Entered by you");
  await expect(window).toContainText("Projected unused: unknown");
  await app.observe(id, 40);
  expect((await app.window(id)).balance.status).toBe("Current");
});

test("L2-016#1 L2-016#2 L2-014#2 independent short reset with estimated renewal", async ({ app }) => {
  await app.at("2027-01-01T00:00:00Z");
  const w = { account: "Example", remaining: 1, reserve: 0, reset: "2027-01-01T05:00:00Z" };
  const ids = [
    await app.addWindow({ ...w, renewHours: 5, allowance: 20 }),
    await app.addWindow({ ...w, label: "weekly", reset: "2027-01-07T00:00:00Z" }),
    await app.addWindow({ ...w, account: "Secondary" }),
  ];
  await app.at("2027-01-01T06:00:00Z");
  const balances = await Promise.all(ids.map(async (id) => (await app.window(id)).balance));
  expect(balances.map((b) => b.remaining)).toEqual([20, 1, null]);
  expect(balances.map((b) => b.status)).toEqual(["Estimated", "Current", "Unknown"]);
});
