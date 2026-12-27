// Traces to: L2-013, L2-014, L2-015, L2-019
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
test("L2-014#1 L2-014#4 L2-015#1 L2-015#3 L2-019#1 L2-019#3 retain corrections and expire observations", async ({
  app,
  page,
}) => {
  await app.stop();
  app.time = "2027-01-01T00:00:00Z";
  await app.start();
  const w = {
    provider: "claude",
    account: "Example",
    label: "weekly",
    remaining: 40,
    reserve: 2,
    reset: "2027-01-07T00:00:00Z",
    signedIn: true,
  };
  await app.write("windows", w);
  const current = await app.write("windows", { ...w, remaining: 12 });
  expect(current.history.map((o) => o.remaining)).toEqual([40, 12]);
  expect(current.history[0].observed).toContain("2027-01-01");
  await page.reload();
  await page.getByText(/Capacity ·/).click();
  await expect(page.getByText(/Available 10 requests/)).toBeVisible();
  await app.stop();
  app.time = "2027-01-02T01:00:00Z";
  await app.start();
  await page.getByText(/Capacity ·/).click();
  await expect(page.getByText(/Stale · manual/)).toBeVisible();
  await expect(page.getByText(/Forecast unused unknown/)).toBeVisible();
  expect((await app.write("windows", w)).capacity[0].status).toBe("Current");
});
test("L2-016#1 L2-016#2 L2-014#2 independent short reset with estimated renewal", async ({
  app,
}) => {
  await app.stop();
  app.time = "2027-01-01T00:00:00Z";
  await app.start();
  const w = {
    provider: "codex",
    account: "Example",
    label: "short",
    remaining: 1,
    reserve: 0,
    reset: "2027-01-01T05:00:00Z",
    signedIn: true,
  };
  await app.write("windows", { ...w, renewHours: 5, allowance: 20 });
  await app.write("windows", {
    ...w,
    label: "weekly",
    reset: "2027-01-07T00:00:00Z",
  });
  await app.write("windows", { ...w, account: "Secondary" });
  await app.stop();
  app.time = "2027-01-01T06:00:00Z";
  await app.start();
  const state = await app.read();
  expect(state.windows.map((w) => w.remaining)).toEqual([20, 1, null]);
  expect(state.capacity.map((c) => c.status)).toEqual([
    "Estimated",
    "Current",
    "Unknown",
  ]);
});
