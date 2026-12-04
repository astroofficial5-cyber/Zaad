// قائمة الكاش: بتشمل كل ملفات البناء، وبتتغير النسخة لما المحتوى يتغير.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPrecacheManifest, injectBuild, BUILD_PLACEHOLDER, PRECACHE_PLACEHOLDER } from "../scripts/precacheManifest.mjs";

const sample = () => [
  { path: "index.html", data: "<html>" },
  { path: "sw.js", data: "self" },
  { path: "precache.json", data: "{}" },
  { path: "_next/static/chunks/a.js", data: "a()" },
  { path: "audio/adhan/makkah.mp3", data: "mp3" },
];

test("القائمة بتستبعد sw.js و precache.json، وبتبدأ بالجذر", () => {
  const m = buildPrecacheManifest(sample());
  assert.equal(m.urls[0], "./");
  assert.ok(m.urls.includes("./index.html"));
  assert.ok(m.urls.includes("./_next/static/chunks/a.js"));
  assert.ok(m.urls.includes("./audio/adhan/makkah.mp3"));
  assert.ok(!m.urls.includes("./sw.js"));
  assert.ok(!m.urls.includes("./precache.json"));
});

test("النسخة ثابتة لنفس المحتوى، وبتتغير لما أي ملف يتغير", () => {
  const a = buildPrecacheManifest(sample());
  const b = buildPrecacheManifest(sample());
  assert.equal(a.version, b.version);
  const changed = sample();
  changed[0].data = "<html>new";
  assert.notEqual(buildPrecacheManifest(changed).version, a.version);
});

test("الترتيب ما بيعتمدش على ترتيب الإدخال", () => {
  const reversed = sample().reverse();
  assert.deepEqual(buildPrecacheManifest(reversed).urls, buildPrecacheManifest(sample()).urls);
});

test("المسارات فيها مسافات بتتعمل encode", () => {
  const m = buildPrecacheManifest([{ path: "my file.png", data: "x" }]);
  assert.ok(m.urls.includes("./my%20file.png"));
});

test("حقن النسخة والقائمة في sw.js", () => {
  const sw = `const BUILD = ${BUILD_PLACEHOLDER};\nconst PRECACHE = ${PRECACHE_PLACEHOLDER};\n`;
  const m = buildPrecacheManifest(sample());
  const out = injectBuild(sw, m);
  assert.ok(out.includes(`const BUILD = "${m.version}"`));
  assert.ok(out.includes(JSON.stringify(m.urls)));
  assert.ok(!out.includes("__ZAAD_BUILD__"));
});

test("لو العلامات مش موجودة الحقن بيرمي خطأ", () => {
  assert.throws(() => injectBuild("const x = 1;", buildPrecacheManifest(sample())));
});
