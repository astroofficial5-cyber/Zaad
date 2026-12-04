// PWA: المانيفست فيه أيقونات PNG قابلة للتثبيت، والـ service worker بيتبني مع قائمة الكاش.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../public/manifest.json", import.meta.url), "utf8"));
const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

test("المانيفست: أيقونات PNG 192 و512 موجودة فعلاً، وفيه أيقونة maskable", () => {
  const sizes = manifest.icons.filter((i) => i.type === "image/png").map((i) => i.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
  for (const i of manifest.icons) {
    const path = new URL("../public/" + i.src.replace("./", ""), import.meta.url);
    assert.ok(existsSync(path), `missing ${i.src}`);
  }
});

test("الـ service worker: اسم الكاش بيتحدد وقت البناء، والقائمة بتتحقن من السكريبت", () => {
  assert.ok(sw.includes('const BUILD = "__ZAAD_BUILD__"'));
  assert.ok(sw.includes('const CACHE = "zaad-" + BUILD'));
  assert.ok(sw.includes("/*ZAAD_PRECACHE*/[]"));
  assert.ok(!sw.includes("zaad-v11"));
});

test("سكريبت البناء بيتشغل بعد next build", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(pkg.scripts.build.includes("next build") && pkg.scripts.build.includes("scripts/gen-precache.mjs"));
});
