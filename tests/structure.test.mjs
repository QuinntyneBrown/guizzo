// Traces to: L2-067
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { verify } from "../scripts/structure.mjs";
test("L2-067#2 refuse inline markup, styles and utility frameworks", () => {
  for (const source of [
    '@Component({template:"ok"})',
    '@Component({styles:[""]})',
    '@Component({templateUrl:"a.html",styleUrl:"a.scss",styles:[]})',
  ])
    assert.throws(() => verify(source, {}, () => true));
  for (const name of ["tailwindcss", "@unocss/core", "windicss"])
    assert.throws(() => verify("", { [name]: "1" }, () => true));
});
test("Angular components have separate template and stylesheet files", () => {
  const pkg = JSON.parse(readFileSync("web/package.json"));
  for (const file of readdirSync("web/src", { recursive: true }).filter(
    (file) => file.endsWith(".ts"),
  )) {
    const path = "web/src/" + file;
    verify(
      readFileSync(path, "utf8"),
      { ...pkg.dependencies, ...pkg.devDependencies },
      (ref) =>
        existsSync(
          new URL(
            ref,
            new URL("../" + path.replaceAll("\\", "/"), import.meta.url),
          ),
        ),
    );
  }
});
