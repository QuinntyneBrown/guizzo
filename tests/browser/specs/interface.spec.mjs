// Traces to: L2-060, L2-061, L2-063, L2-064, L2-065, L2-066, L2-072
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "../pages/guizzo.mjs";
import { dialogs, openDialog, populate, screens, show } from "../pages/screens.mjs";
import { installModel } from "../pages/model.mjs";

const WIDTHS = [[360, 740], [768, 1024], [1280, 800], [1920, 1080]];
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe.configure({ timeout: 180_000 });

/** How far the page, or an open dialog, scrolls sideways, and any control pushed off the screen. */
const overflow = (page) =>
  page.evaluate(() => {
    const root = document.querySelector("dialog[open]") ?? document.documentElement;
    const scrollable = (e) => {
      for (let p = e.parentElement; p && p !== root; p = p.parentElement)
        if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return true;
      return false;
    };
    const off = [...root.querySelectorAll("a[href], button, input, select, textarea")]
      .filter((e) => e.checkVisibility({ visibilityProperty: true }) && !scrollable(e))
      .filter((e) => {
        const box = e.getBoundingClientRect();
        return box.width > 1 && (box.right > innerWidth + 1 || box.left < -1) && !e.closest(".visually-hidden, .skip-link");
      })
      .map((e) => e.outerHTML.slice(0, 80));
    return { sideways: Math.max(0, root.scrollWidth - root.clientWidth), off };
  });
const fits = { sideways: 0, off: [] };

const audit = async (page, name) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), name).toEqual([]);
};

for (const [width, height] of WIDTHS) {
  test(`L2-060#1 every screen and dialog fits at ${width} px`, async ({ app, page }) => {
    await page.setViewportSize({ width, height });
    const seed = await populate(app);
    for (const path of screens(seed)) {
      await show(app, path);
      expect(await overflow(page), path).toEqual(fits);
    }
    for (const [path, name] of dialogs(seed)) {
      await openDialog(app, path, name);
      expect(await overflow(page), `${path} ${name}`).toEqual(fits);
    }
  });
}

test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });

  test("L2-060#2 L2-072#2 planning, reordering, approving and cancelling work by tapping", async ({ app, page }) => {
    const seed = await populate(app);
    const tap = (name) => page.getByRole("button", { name, exact: true }).first().tap();
    await show(app, "/plan");
    const order = async () => (await app.state()).items.map((i) => i.title);
    const before = await order();
    await page.getByRole("button", { name: /^Move .* down$/ }).first().tap();
    await expect.poll(order).not.toEqual(before);
    await show(app, "/work/" + seed.draft);
    await tap("Review and approve");
    await page.getByRole("dialog").getByRole("button", { name: /^Approve/ }).tap();
    await expect.poll(async () => (await app.item(seed.draft)).approved).toBe(true);
    await show(app, "/send/" + seed.ready);
    await tap("Send to Tutti");
    await expect(page.getByRole("region", { name: "Sent to Tutti" })).toBeVisible();
    await show(app, "/jobs?id=" + seed.running.id);
    await tap("Cancel job");
    await page.getByRole("dialog").getByRole("button", { name: "Cancel job" }).tap();
    await expect.poll(() => app.requests.filter((r) => r.endsWith("/cancel")).length).toBe(1);
  });

  test("L2-060#3 every touch target is at least 24 by 24 pixels", async ({ app, page }) => {
    const seed = await populate(app);
    const small = () =>
      page.evaluate(() =>
        [...(document.querySelector("dialog[open]") ?? document).querySelectorAll("a[href], button, input, select, textarea, summary")]
          .filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest(".visually-hidden, .skip-link"))
          // A link inside a sentence is exempt; a ticked box is measured with its label.
          .filter((e) => !(e.tagName === "A" && getComputedStyle(e).display === "inline" && e.parentElement.textContent.trim() !== e.textContent.trim()))
          .map((e) => (["checkbox", "radio"].includes(e.type) ? (e.closest("label") ?? e) : e))
          .filter((e) => {
            const box = e.getBoundingClientRect();
            return box.width > 1 && (box.width < 24 || box.height < 24);
          })
          .map((e) => e.outerHTML.slice(0, 90)),
      );
    for (const path of screens(seed)) {
      await show(app, path);
      expect(await small(), path).toEqual([]);
    }
    for (const [path, name] of dialogs(seed)) {
      await openDialog(app, path, name);
      expect(await small(), `${path} ${name}`).toEqual([]);
    }
  });
});

const background = (page) => page.evaluate(() => getComputedStyle(document.querySelector(".gz")).backgroundColor);

test("L2-061#1 the system theme is followed until one is chosen, and the choice stays", async ({ app, page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await show(app, "/settings");
  const light = await background(page);
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await background(page);
  expect(dark).not.toBe(light);
  await app.input("Theme").selectOption("light");
  await expect.poll(() => background(page)).toBe(light);
  await page.reload();
  await expect.poll(() => background(page)).toBe(light);
  await expect(app.input("Theme")).toHaveValue("light");
});

test("L2-061#2 every screen uses Guizzo's name and tokens in both themes", async ({ app, page }) => {
  const seed = await populate(app);
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of screens(seed)) {
      await show(app, path);
      await expect(page, path).toHaveTitle(/Guizzo/);
      await expect(page.locator("body"), path).not.toContainText(/Tutti Peer|Peer Network/);
    }
  }
  const styles = readdirSync("web/src/app", { recursive: true }).map(String).filter((f) => f.endsWith(".scss"));
  for (const file of styles)
    expect(readFileSync("web/src/app/" + file, "utf8"), file).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i);
});

test("L2-061#3 the next action is visible without scrolling on a phone and a laptop", async ({ app, page }) => {
  await populate(app);
  for (const [width, height] of [[360, 640], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await show(app, "/");
    await expect(page.getByRole("heading", { name: "Ready to send" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("link", { name: "Review and send" })).toBeInViewport({ ratio: 1 });
  }
});

test("L2-063#1 jobs and tokens are never called progress, outcomes or value", async ({ app, page }) => {
  app.run = { inputTokens: 100, outputTokens: 20, costUsd: 1 };
  const seed = await populate(app);
  const claim = /\b(jobs?|tokens?|requests?)\b[^.\n]{0,40}\b(progress(ed)?|outcomes?|value|achiev\w*|deliver\w*|productiv\w*)\b/i;
  for (const path of screens(seed)) {
    await show(app, path);
    expect(await page.getByRole("main").innerText(), path).not.toMatch(claim);
  }
});

test("L2-063#2 estimated, stale and unknown values are said in words", async ({ app, page }) => {
  const seed = await populate(app);
  await show(app, "/capacity");
  await expect(page.getByRole("main")).toContainText(/unknown/i);
  await show(app, "/review");
  await expect(page.getByRole("main")).toContainText("(estimated)");
  await expect(page.getByRole("main")).toContainText("unknown, left out of averages");
  await show(app, "/jobs?id=" + seed.done.id);
  await expect(page.getByRole("main")).toContainText("unconfirmed");
  await app.advance(9000 * 3600);
  await show(app, "/capacity");
  await expect(page.getByRole("main")).toContainText(/stale/i);
});

for (const scheme of ["light", "dark"]) {
  test(`L2-064#1 screens and dialogs pass WCAG 2.2 AA checks, ${scheme}`, async ({ app, page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    const seed = await populate(app);
    for (const path of screens(seed)) {
      await show(app, path);
      await audit(page, path);
    }
    for (const [path, name] of dialogs(seed)) {
      await openDialog(app, path, name);
      await audit(page, `${path} ${name}`);
    }
  });

  test(`L2-064#5 control edges and focus rings contrast at least 3 to 1, ${scheme}`, async ({ app, page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await app.addGoal();
    await show(app, "/goals");
    await app.click("New goal");
    await expect(page.getByRole("dialog").locator("input").first()).toBeVisible();
    const ratios = await page.evaluate(() => {
      const channels = (c) => c.match(/[\d.]+/g).map(Number);
      const luminance = (c) => {
        const [r, g, b] = channels(c).map((v) => {
          const x = v / 255;
          return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a, b) => {
        const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      };
      const behind = (e) => {
        for (let p = e.parentElement; p; p = p.parentElement) {
          const c = getComputedStyle(p).backgroundColor;
          if ((channels(c)[3] ?? 1) > 0) return c;
        }
        return "rgb(255,255,255)";
      };
      const input = document.querySelector("dialog[open] input");
      input.focus();
      const style = getComputedStyle(input);
      return {
        edge: ratio(style.borderTopColor, behind(input)),
        focus: ratio(style.outlineStyle === "none" ? style.borderTopColor : style.outlineColor, behind(input)),
      };
    });
    expect(ratios.edge, "field edge").toBeGreaterThanOrEqual(3);
    expect(ratios.focus, "focus ring").toBeGreaterThanOrEqual(3);
  });
}

/** Tabs until the control has focus, checking each stop is visible and unobscured. */
async function tabTo(page, locator) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const box = e.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      const style = getComputedStyle(e);
      return {
        name: e.outerHTML.slice(0, 80),
        seen: style.outlineStyle !== "none" || style.boxShadow !== "none",
        covered: !(top && (e.contains(top) || top.contains(e) || e.labels?.[0]?.contains(top))),
      };
    });
    if (!stop) continue;
    expect([stop.seen, stop.covered], stop.name).toEqual([true, false]);
    if (await locator.evaluate((e) => e === document.activeElement)) return;
  }
  throw Error("Never reached by keyboard: " + locator);
}

test("L2-064#2 L2-072#2 the core journeys complete by keyboard with visible focus", async ({ app, page }) => {
  // Without smooth scrolling a focused control is in place as soon as it has focus.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const seed = await populate(app);
  const press = async (locator, key = "Enter") => {
    await tabTo(page, locator);
    await page.keyboard.press(key);
  };
  const button = (name) => page.getByRole("button", { name, exact: true }).first();
  await show(app, "/work/" + seed.draft);
  await press(button("Review and approve"));
  await press(page.getByRole("dialog").getByRole("button", { name: /^Approve/ }));
  await expect.poll(async () => (await app.item(seed.draft)).approved).toBe(true);
  await show(app, "/");
  await press(page.getByRole("link", { name: "Review and send" }));
  await press(button("Send to Tutti"));
  await expect(page.getByRole("region", { name: "Sent to Tutti" })).toBeVisible();
  await show(app, "/work/" + seed.done.itemId);
  await press(page.getByLabel("Tests pass", { exact: true }), "Space");
  await press(button("Accept and close"));
  await expect.poll(async () => (await app.item(seed.done.itemId)).closedAt).not.toBeNull();
});

test("L2-064#3 focus moves into a dialog and returns to its trigger", async ({ app, page }) => {
  const seed = await populate(app);
  for (const [path, name] of dialogs(seed)) {
    const trigger = await openDialog(app, path, name);
    const inside = () => page.evaluate(() => Boolean(document.activeElement.closest("dialog[open]")));
    expect(await inside(), `${path} ${name}`).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger, `${path} ${name}`).toBeFocused();
  }
});

test("L2-064#4 content reflows at 320 px and with text at 200%", async ({ app, page }) => {
  const seed = await populate(app);
  for (const [viewport, size] of [[{ width: 320, height: 640 }, ""], [{ width: 1280, height: 800 }, "200%"]]) {
    await page.setViewportSize(viewport);
    for (const path of screens(seed)) {
      await show(app, path);
      await page.evaluate((value) => (document.documentElement.style.fontSize = value), size);
      expect(await overflow(page), `${viewport.width} ${size} ${path}`).toEqual(fits);
    }
  }
});

test("L2-065#1 plan changes, job updates, progress and saves are announced", async ({ app, page }) => {
  await installModel(page, { availability: "downloadable" });
  const seed = await populate(app);
  await show(app, "/");
  const link = page.getByRole("link", { name: "Review and send" });
  await link.focus();
  await app.addItem({ title: "Urgent", goalId: seed.goalId, value: 5, due: "2027-01-02", estimate: 5 });
  await expect(page.getByRole("status", { name: "Updates" })).toContainText("Plan updated");
  await expect(link).toBeFocused();
  await show(app, "/jobs?id=" + seed.running.id);
  app.finished = true;
  await expect(page.getByRole("status").filter({ hasText: "The agent finished" }).or(page.getByRole("status", { name: "Updates" }).filter({ hasText: /./ })).first()).toBeVisible();
  await show(app, "/inbox");
  await app.input("Idea").fill("Another idea");
  await app.click("Save idea");
  await expect(page.getByRole("status").filter({ hasText: /saved/i }).first()).toBeVisible();
  await show(app, "/assist");
  await app.click("Download model");
  await page.evaluate(() => window.fake.progress(0.5));
  await expect(page.getByRole("progressbar", { name: "Download progress" })).toHaveJSProperty("value", 50);
});

test("L2-065#2 each error is text linked to its field and the first is focused", async ({ app, page }) => {
  await show(app, "/goals");
  await app.click("New goal");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Save goal" }).click();
  await expect(dialog.locator("[aria-invalid=true]").first()).toBeFocused();
  const fields = await dialog.locator("[aria-invalid=true]").evaluateAll((all) =>
    all.map((e) => ({
      id: e.id,
      error: (e.getAttribute("aria-describedby") ?? "").split(" ")
        .map((id) => document.getElementById(id)?.textContent.trim() ?? "").join(""),
    })),
  );
  expect(fields.length).toBeGreaterThan(2);
  for (const field of fields) expect(field.error, field.id).not.toBe("");
});

test("L2-065#3 every meter has its values and label in text", async ({ app, page }) => {
  const seed = await populate(app);
  let meters = 0;
  for (const path of screens(seed)) {
    await show(app, path);
    for (const meter of await page.locator("main progress, main meter, main [role=img]:not(app-brand *), main canvas").all()) {
      meters++;
      await expect(meter, path).toHaveAccessibleName(/\S/);
      expect(await meter.evaluate((e) => e.closest("section, li, div").innerText), path).toMatch(/\d/);
    }
  }
  expect(meters).toBeGreaterThan(0);
});

test("L2-065#4 work is reordered with move up and move down", async ({ app, page }) => {
  await populate(app);
  await show(app, "/plan");
  const order = async () => (await app.state()).items.map((i) => i.title);
  const before = await order();
  await page.getByRole("button", { name: /^Move .* down$/ }).first().click();
  await expect.poll(order).not.toEqual(before);
  await page.getByRole("button", { name: /^Move .* up$/ }).and(page.locator(":enabled")).first().click();
  await expect.poll(order).toEqual(before);
});

const moving = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .filter((e) => {
        const s = getComputedStyle(e);
        const lasts = (v) => v.split(",").some((x) => parseFloat(x) > 0.01);
        return (s.animationName !== "none" && lasts(s.animationDuration)) || lasts(s.transitionDuration) || s.scrollBehavior === "smooth";
      })
      .map((e) => e.tagName + "." + e.className),
  );

test("L2-066#1 with reduced motion nothing animates or scrolls smoothly", async ({ app, page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const seed = await populate(app);
  for (const path of screens(seed)) {
    await show(app, path);
    expect(await moving(page), path).toEqual([]);
  }
  for (const [path, name] of dialogs(seed)) {
    await openDialog(app, path, name);
    expect(await moving(page), `${path} ${name}`).toEqual([]);
  }
});

test("L2-066#2 with reduced motion downloads and saves still show progress", async ({ app, page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await installModel(page, { availability: "downloadable" });
  await show(app, "/assist");
  await app.click("Download model");
  await page.evaluate(() => window.fake.progress(0.3));
  await expect(page.getByRole("progressbar", { name: "Download progress" })).toHaveJSProperty("value", 30);
  await page.route("**/api/ideas", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await show(app, "/inbox");
  await app.input("Idea").fill("Slow idea");
  await app.click("Save idea");
  await expect(page.getByRole("status").filter({ hasText: "Working…" })).toBeInViewport();
});
