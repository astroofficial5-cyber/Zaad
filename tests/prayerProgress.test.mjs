// نسبة الوقت للصلاة القادمة، وفترة اليوم للخلفية.
import { test } from "node:test";
import assert from "node:assert/strict";
import { prayerProgress, dayPeriod } from "../lib/time.js";

const M = { Fajr: 300, Dhuhr: 720, Asr: 900, Maghrib: 1080, Isha: 1200 };

test("النسبة: في نص المدة بين الظهر والعصر = 0.5", () => {
  assert.equal(prayerProgress(M, 810), 0.5);
});

test("بعد آخر صلاة ما فيش قادمة اليوم: null", () => {
  assert.equal(prayerProgress(M, 1250), null);
});

test("قبل الفجر: النسبة من بداية اليوم", () => {
  assert.equal(prayerProgress(M, 150), 0.5);
});

test("فترات اليوم: فجر ونهار وغروب وليل", () => {
  assert.equal(dayPeriod(200, 360, 1080), "fajr");
  assert.equal(dayPeriod(700, 360, 1080), "day");
  assert.equal(dayPeriod(1100, 360, 1080), "sunset");
  assert.equal(dayPeriod(1300, 360, 1080), "night");
  assert.equal(dayPeriod(700, null, null), "day");
  assert.equal(dayPeriod(1300, NaN, NaN), "day");
});
