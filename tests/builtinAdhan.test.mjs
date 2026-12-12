// المؤذنون المدمجين: القائمة، المعرّفات، وبناء الرابط مع مسار /Zaad/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILTIN_ADHANS, builtinId, isBuiltinId, findBuiltin, builtinSrc } from "../lib/builtinAdhan.js";

test("القائمة فيها المؤذنين الأربعة بالملفات المطلوبة", () => {
  assert.deepEqual(BUILTIN_ADHANS.map((a) => a.file), ["makkah.mp3", "madinah.mp3", "adhan-masri.mp3", "takbir.mp3"]);
});

test("المعرّف بيبدأ بـ builtin: ومفيش تصادم مع الملفات المحلية", () => {
  assert.equal(builtinId("makkah"), "builtin:makkah");
  assert.equal(isBuiltinId("builtin:makkah"), true);
  assert.equal(isBuiltinId("3f2a9c"), false);
  assert.equal(isBuiltinId(null), false);
});

test("البحث عن مؤذن بمعرّفه", () => {
  assert.equal(findBuiltin("builtin:egypt").file, "adhan-masri.mp3");
  assert.equal(findBuiltin("builtin:unknown"), null);
  assert.equal(findBuiltin(null), null);
});

test("الرابط بيحترم مسار /Zaad/ على GitHub Pages", () => {
  const item = findBuiltin("builtin:makkah");
  assert.equal(
    builtinSrc(item, "https://astroofficial5-cyber.github.io/Zaad/"),
    "https://astroofficial5-cyber.github.io/Zaad/audio/adhan/makkah.mp3"
  );
  assert.equal(
    builtinSrc(item, "https://astroofficial5-cyber.github.io/Zaad/index.html?tab=prayer"),
    "https://astroofficial5-cyber.github.io/Zaad/audio/adhan/makkah.mp3"
  );
});
