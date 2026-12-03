// تنقل السور وحفظ العلامة: الحدود، والتحليل.
import { test } from "node:test";
import assert from "node:assert/strict";
import { neighbourSurahs, parseAyaRef, bookmarkValue } from "../lib/quranNav.js";

test("السابقة والتالية، وحدود أول وآخر سورة", () => {
  assert.deepEqual(neighbourSurahs(2), { prev: 1, next: 3 });
  assert.deepEqual(neighbourSurahs(1), { prev: null, next: 2 });
  assert.deepEqual(neighbourSurahs(114), { prev: 113, next: null });
});

test("تحليل العلامة المحفوظة وترفض القيم الفاسدة", () => {
  assert.deepEqual(parseAyaRef("2:255"), { sura: 2, aya: 255 });
  assert.equal(parseAyaRef("0:1"), null);
  assert.equal(parseAyaRef("115:1"), null);
  assert.equal(parseAyaRef("abc"), null);
  assert.equal(parseAyaRef(null), null);
});

test("قيمة العلامة بتتكتب وتتقري بنفس الصيغة", () => {
  assert.deepEqual(parseAyaRef(bookmarkValue(18, 10)), { sura: 18, aya: 10 });
});
