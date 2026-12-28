// Traces to: L2-051
import { expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { request as send } from "node:http";
import { connect } from "node:net";
import { networkInterfaces } from "node:os";
import { test } from "../pages/guizzo.mjs";
import { authority, certificate } from "../pages/certificates.mjs";
import { SettingsPage } from "../pages/settings.page.mjs";
import { SignInPage } from "../pages/sign-in.page.mjs";

test.use({ ignoreHTTPSErrors: true });

const PASSPHRASE = "a long test passphrase";

/** Turns network access on with a throwaway certificate and restarts into it. */
async function expose(app, info) {
  const tls = certificate(authority(info.outputPath("tls")), { host: "localhost" });
  await app.api("PUT", "/settings/access", {
    enabled: true, passphrase: PASSPHRASE, certificate: tls.files.certificate, certificateKey: tls.files.key,
    host: "localhost", port: 5168,
  });
  await app.stop();
  await app.start();
  expect(app.url).toMatch(/^https:/);
}

const attempt = (app, passphrase) =>
  app.page.request.post(app.url + "/api/sign-in", { headers: { origin: app.url }, data: { passphrase } });

/** Every API route declared in the server's source, with placeholders filled. */
function routes() {
  const found = [];
  for (const file of readdirSync("api", { recursive: true }).map(String)) {
    if (!file.endsWith(".cs") || /^(bin|obj)/.test(file)) continue;
    for (const [, method, path] of readFileSync("api/" + file, "utf8").matchAll(/api\.Map(Get|Post|Put|Delete)\("([^"]+)"/g))
      found.push([method.toUpperCase(), path.replace(/\{[^}]+:int\}/g, "1").replace(/\{[^}]+\}/g, "x")]);
  }
  return found;
}

const lanAddress = () =>
  Object.values(networkInterfaces()).flat().find((a) => a.family === "IPv4" && !a.internal)?.address;

test("L2-051#1 by default another computer is refused", async ({ app }) => {
  const address = lanAddress();
  test.skip(!address, "This computer has no other network address to try.");
  const port = Number(new URL(app.url).port);
  const refused = await new Promise((resolve) => {
    const socket = connect({ host: address, port });
    socket.setTimeout(3000, () => (socket.destroy(), resolve("no answer")));
    socket.on("connect", () => (socket.destroy(), resolve(false)));
    socket.on("error", (error) => resolve(error.code));
  });
  expect(["ECONNREFUSED", "no answer"]).toContain(refused);
});

test("L2-051#2 network access needs a passphrase and a certificate", async ({ app, page }) => {
  await expect(app.api("PUT", "/settings/access", { enabled: true, host: "localhost" })).rejects.toThrow(
    "needs a passphrase",
  );
  await expect(
    app.api("PUT", "/settings/access", { enabled: true, host: "localhost", passphrase: PASSPHRASE }),
  ).rejects.toThrow("needs a readable certificate");
  await new SettingsPage(app).open();
  await app.input("Passphrase").fill("short");
  await app.click("Allow phones and tablets");
  await expect(page.getByRole("region", { name: "Other devices" })).toContainText("at least 12 characters");
  expect((await app.state()).settings.access.enabled).toBe(false);
});

test("L2-051#3 without a session every route but sign-in answers 401 with no data", async ({ app, page }, info) => {
  await app.addGoal({ title: "Private goal" });
  await expose(app, info);
  const all = routes().filter(([, path]) => path !== "/sign-in");
  expect(all.length).toBeGreaterThan(40);
  for (const [method, path] of all) {
    const response = await page.request.fetch(app.url + "/api" + path, {
      method, headers: { origin: app.url }, data: method === "GET" ? undefined : {},
    });
    const name = method + " " + path;
    expect(response.status(), name).toBe(401);
    expect(await response.text(), name).not.toContain("Private goal");
  }
  await app.open("/");
  const screen = new SignInPage(app);
  await screen.signIn("not the passphrase at all");
  await expect(screen.main()).toContainText("That passphrase is not right");
  await screen.signIn(PASSPHRASE);
  await expect(page).not.toHaveURL(/sign-in/);
  await app.open("/goals");
  await expect(screen.main()).toContainText("Private goal");
});

test("L2-051#4 after ten failures in a minute the next try is delayed and recorded", async ({ app }, info) => {
  await expose(app, info);
  for (let i = 0; i < 10; i++) expect((await attempt(app, "wrong passphrase " + i)).status()).toBe(401);
  const started = Date.now();
  expect((await attempt(app, "one more wrong one")).status()).toBe(401);
  expect(Date.now() - started).toBeGreaterThanOrEqual(4900);
  await app.stop();
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(app.db, { readOnly: true });
  expect(db.prepare("select count(*) as n from Audit where Event = 'Sign-in delayed'").get().n).toBe(1);
  db.close();
});

test("L2-051#5 a change from a foreign Host or Origin is refused", async ({ app }) => {
  const url = new URL(app.url);
  const post = (headers) =>
    new Promise((resolve, reject) => {
      const req = send(
        { host: url.hostname, port: url.port, path: "/api/ideas", method: "POST", headers: { "content-type": "application/json", ...headers } },
        (res) => (res.resume(), resolve(res.statusCode)),
      );
      req.on("error", reject);
      req.end(JSON.stringify({ title: "Planted" }));
    });
  expect(await post({ origin: "https://evil.invalid" })).toBe(403);
  expect(await post({ origin: app.url, host: "evil.invalid" })).toBe(403);
  expect(await post({})).toBe(403);
  expect((await app.state()).items).toEqual([]);
});
