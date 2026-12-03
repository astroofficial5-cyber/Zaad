// PWA: المانيفست فيه أيقونات PNG قابلة للتثبيت، والـ service worker بيخزن ملفات الأساس.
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

test("الـ service worker: نسخة جديدة، وبيخزن نص القرآن والخطوط", () => {
  assert.ok(sw.includes('"zaad-v10"'));
  assert.ok(sw.includes("./quran/quran-uthmani.json"));
  assert.ok(sw.includes("./fonts/AmiriQuran-Regular.ttf"));
});
