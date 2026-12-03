// جلسات الأذكار: الصباح يتصفّر بعد المغرب، والمساء يتصفّر بعد العصر، والباقي بتاريخ اليوم.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionCivilKey } from "../lib/azkarSession.js";

const today = { y: 2026, m: 12, d: 3 };
const yesterday = "2026-12-02";
const todayK = "2026-12-03";
const T = { Asr: 930, Maghrib: 1080 }; // 15:30 و 18:00

test("الصباح: قبل المغرب بيفضل على جلسة الأمس، وبعد المغرب يبدأ جلسة اليوم", () => {
  assert.equal(sessionCivilKey("morning", 540, today, T), yesterday);
  assert.equal(sessionCivilKey("morning", 1079, today, T), yesterday);
  assert.equal(sessionCivilKey("morning", 1080, today, T), todayK);
  assert.equal(sessionCivilKey("morning", 1300, today, T), todayK);
});

test("المساء: قبل العصر جلسة الأمس، وبعد العصر جلسة اليوم", () => {
  assert.equal(sessionCivilKey("evening", 900, today, T), yesterday);
  assert.equal(sessionCivilKey("evening", 930, today, T), todayK);
  assert.equal(sessionCivilKey("evening", 1200, today, T), todayK);
});

test("الأقسام الأخرى بتاريخ اليوم دايماً", () => {
  assert.equal(sessionCivilKey("after-prayer", 540, today, T), todayK);
  assert.equal(sessionCivilKey("sleep-wake", 100, today, T), todayK);
});

test("لو أوقات الصلاة مش معروفة بنرجع لتاريخ اليوم", () => {
  assert.equal(sessionCivilKey("morning", 540, today, null), todayK);
  assert.equal(sessionCivilKey("evening", 540, today, { Asr: null, Maghrib: null }), todayK);
});
