// Traces to: L2-053, L2-054, L2-055
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, rmSync } from "node:fs";
import { PlanPage } from "../pages/plan.page.mjs";

function edit(app, sql) {
  const db = new DatabaseSync(app.db);
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}

/** Replaces the database with one written by the previous schema, holding synthetic records. */
async function previousRelease(app) {
  await app.stop();
  for (const file of [app.db, app.db + "-wal", app.db + "-shm"]) rmSync(file, { force: true });
  edit(app, readFileSync("tests/browser/fixtures/schema6.sql", "utf8"));
}

test("L2-055#1 L2-055#2 migrate an existing workspace without losing records", async ({ app }) => {
  await previousRelease(app);
  edit(app, "DROP TABLE edits; PRAGMA user_version=5");
  await app.start();
  const state = await app.state();
  expect(state.goals[0].title).toBe("Grow readership");
  expect(state.goals[0].checkIns.map((c) => c.value)).toEqual([15]);
  expect(state.items.map((i) => i.title)).toEqual(["Keep me"]);
  expect(state.windows.map((w) => w.balance.remaining)).toEqual([40]);
  await app.api("POST", "/ideas", { title: "Keep history" });
});

test("L2-055#4 refuse a newer schema", async ({ app }) => {
  await app.stop();
  edit(app, "PRAGMA user_version=999");
  await expect(app.start()).rejects.toThrow("newer");
});

test("L2-053#1 malformed or unknown fields never write", async ({ app, page }) => {
  for (const data of [{ title: "Draft", unknown: "extra" }, "{"]) {
    const response = await page.request.post(app.url + "/api/ideas", {
      headers: { origin: app.url, "content-type": "application/json" },
      data,
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).status).toBe(400);
    expect((await app.state()).revision).toBe(0);
  }
});

test("L2-054#2 L2-053#2 L2-053#4 local page assets and safe repository addresses", async ({ app, page }) => {
  const external = [];
  page.on("request", (r) => {
    if (new URL(r.url()).origin !== app.url) external.push(r.url());
  });
  const title = "<strong>Plain text</strong>";
  await app.api("POST", "/ideas", { title });
  const plan = new PlanPage(app);
  await plan.open();
  await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
  expect(external).toEqual([]);
  for (const repository of ["http://example.invalid", "https://user@example.invalid"])
    await expect(app.addItem({ title, repository, ref: "main", ready: false })).rejects.toThrow("HTTPS");
});

test("L2-055#3 failed migration preserves earlier data", async ({ app }) => {
  await previousRelease(app);
  edit(app, "UPDATE items SET data='{'");
  await expect(app.start()).rejects.toThrow("Migration failed");
  const db = new DatabaseSync(app.db);
  try {
    expect(db.prepare("PRAGMA user_version").get().user_version).toBe(6);
    expect(db.prepare("SELECT data FROM goals").get().data).toContain("Grow readership");
    expect(
      db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='__EFMigrationsHistory'").get().n,
    ).toBe(0);
  } finally {
    db.close();
  }
});
