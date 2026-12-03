// آية اليوم: ثابتة لنفس اليوم، ومختلفة بين الأيام غالباً، ومن النص المحلي فقط.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyVerseIndex, pickDailyVerse } from "../lib/dailyVerse.js";

const suras = [
  { n: 1, name: "الفاتحة", ayas: [{ n: 1, text: "أ" }, { n: 2, text: "ب" }] },
  { n: 2, name: "البقرة", ayas: [{ n: 1, text: "ج" }, { n: 2, text: "د" }, { n: 3, text: "هـ" }] },
];

test("نفس اليوم بيرجّع نفس الآية", () => {
  const a = pickDailyVerse(suras, { y: 2026, m: 12, d: 3 });
  const b = pickDailyVerse(suras, { y: 2026, m: 12, d: 3 });
  assert.deepEqual(a, b);
});

test("الاختيار دايماً من الآيات الموجودة وبيحمل السورة والرقم", () => {
  for (let d = 1; d <= 28; d++) {
    const v = pickDailyVerse(suras, { y: 2026, m: 2, d });
    assert.ok(v);
    const found = suras.find((s) => s.n === v.sura).ayas.find((a) => a.n === v.aya);
    assert.equal(found.text, v.text);
  }
});

test("أيام مختلفة بتعطي مواقع مختلفة في الغالب", () => {
  const seen = new Set();
  for (let d = 1; d <= 30; d++) seen.add(dailyVerseIndex({ y: 2026, m: 3, d }, 6236));
  assert.ok(seen.size > 20);
});

test("بدون نص: null", () => {
  assert.equal(pickDailyVerse([], { y: 2026, m: 1, d: 1 }), null);
  assert.equal(dailyVerseIndex({ y: 2026, m: 1, d: 1 }, 0), -1);
});
