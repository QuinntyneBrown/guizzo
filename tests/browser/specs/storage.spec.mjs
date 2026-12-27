// Traces to: L2-053, L2-054, L2-055
import { test } from "../pages/guizzo.mjs";
import { expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
function edit(app, sql) {
  const db = new DatabaseSync(app.db);
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}
test("L2-055#1 L2-055#2 migrate an existing workspace without losing records", async ({
  app,
  page,
}) => {
  await app.goal();
  await expect(page.locator("article")).toBeVisible();
  await app.stop();
  edit(app, "DROP TABLE edits; PRAGMA user_version=5");
  await app.start();
  expect((await app.read()).goals[0].title).toBe("Grow readership");
  await app.write("items", { title: "Keep history", dependency: "" });
});
test("L2-055#4 refuse a newer schema", async ({ app }) => {
  await app.stop();
  edit(app, "PRAGMA user_version=999");
  await expect(app.start()).rejects.toThrow("newer");
});
test("L2-053#1 malformed or unknown fields never write", async ({
  app,
  page,
}) => {
  const url = page.url();
  for (const data of [{ title: "Draft", unknown: "extra" }, "{"]) {
    const r = await page.request.post(url + "api/items/0", {
      headers: {
        origin: new URL(url).origin,
        "content-type": "application/json",
      },
      data,
    });
    expect(r.status()).toBe(400);
    expect((await r.json()).status).toBe(400);
    expect((await app.read()).revision).toBe(0);
  }
});
test("L2-054#2 L2-053#2 L2-053#4 local page assets and safe repository addresses", async ({
  app,
  page,
}) => {
  const external = [];
  const origin = new URL(page.url()).origin;
  page.on("request", (r) => {
    if (new URL(r.url()).origin !== origin) external.push(r.url());
  });
  const title = "<strong>Plain text</strong>";
  await app.write("items", { title, dependency: "" });
  await page.reload();
  await expect(
    page.locator("section[aria-label=Plan] strong").filter({ hasText: title }),
  ).toBeVisible();
  expect(external).toEqual([]);
  for (const repository of [
    "http://example.invalid",
    "https://user@example.invalid",
  ])
    await expect(
      app.write("items", { title, dependency: "", repository, ref: "main" }),
    ).rejects.toThrow("HTTPS");
});
test("L2-055#3 failed migration preserves earlier data", async ({
  app,
  page,
}) => {
  await app.goal();
  await expect(page.locator("article")).toBeVisible();
  await app.stop();
  edit(app, "DROP TABLE settlements; PRAGMA user_version=4");
  await expect(app.start()).rejects.toThrow("Migration failed");
  const db = new DatabaseSync(app.db);
  try {
    expect(db.prepare("PRAGMA user_version").get().user_version).toBe(4);
    expect(db.prepare("SELECT data FROM goals").get().data).toContain(
      "Grow readership",
    );
    expect(
      db
        .prepare(
          "SELECT count(*) n FROM sqlite_master WHERE name='settlements'",
        )
        .get().n,
    ).toBe(0);
  } finally {
    db.close();
  }
});
