// PWA على GitHub Pages بيتنشر تحت /Zaad/: كل المسارات لازم تكون نسبية، مش مطلقة من الجذر.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("manifest بمسارات نسبية", () => {
  const m = JSON.parse(read("public/manifest.json"));
  assert.equal(m.start_url, "./");
  assert.ok(m.icons.every((i) => i.src.startsWith("./")));
});

test("تسجيل Service Worker بمسار نسبي", () => {
  assert.ok(read("app/page.tsx").includes('register("./sw.js")'));
  assert.ok(!read("app/page.tsx").includes('register("/sw.js")'));
});

test("manifest في layout بمسار نسبي", () => {
  assert.ok(read("app/layout.tsx").includes('manifest: "./manifest.json"'));
});

test("Service Worker: مفيش مسار مطلق من الجذر في الكود", () => {
  const sw = read("public/sw.js");
  assert.ok(!/["']\/(?!\/)/.test(sw.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n").replace(/https?:\/\/\S+/g, "")));
});
