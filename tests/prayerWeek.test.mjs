// الأيام القادمة: طلب واحد لكل شهر مع تخزين محلي، وسبب الخطأ الحقيقي لكل يوم.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { fetchPrayerWeek, PrayerApiError } from "../lib/prayerApi.js";

const T = { Fajr: "05:10", Sunrise: "06:30", Dhuhr: "12:20", Asr: "15:40", Sunset: "18:05", Maghrib: "18:05", Isha: "19:30", Imsak: "05:00", Midnight: "00:20", Firstthird: "22:00", Lastthird: "02:40" };
const realFetch = globalThis.fetch;
const store = new Map();
let calls = [];

beforeEach(() => {
  calls = [];
  store.clear();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
  delete globalThis.localStorage;
});

function monthResponse(y, m, days) {
  const data = [];
  for (let d = 1; d <= days; d++)
    data.push({ timings: T, date: { gregorian: { day: String(d) }, hijri: null }, meta: { timezone: "Africa/Cairo" } });
  return { ok: true, status: 200, json: async () => ({ code: 200, data }) };
}

const place = { lat: 30.04, lon: 31.23, tz: "Africa/Cairo" };
const civil = (y, m, d) => ({ y, m, d });

test("ستة أيام عبر شهرين: طلبين فقط (لكل شهر طلب واحد)", async () => {
  globalThis.fetch = async (url) => {
    calls.push(url);
    const m = Number(url.split("/calendar/")[1].split("/")[1].split("?")[0]);
    return monthResponse(2026, m, 31);
  };
  const days = [28, 29, 30, 31].map((d) => civil(2026, 11, d)).concat([civil(2026, 12, 1), civil(2026, 12, 2)]);
  const out = await fetchPrayerWeek({ place, method: 5, school: 0, days });
  assert.equal(calls.length, 2);
  assert.ok(out.every((r) => !(r instanceof Error)));
  assert.equal(out[4].civil.m, 12);
});

test("الكاش: الطلب الثاني لنفس الشهر ما بيكلمش الشبكة", async () => {
  globalThis.fetch = async () => {
    calls.push(1);
    return monthResponse(2026, 12, 31);
  };
  await fetchPrayerWeek({ place, method: 5, school: 0, days: [civil(2026, 12, 4)] });
  await fetchPrayerWeek({ place, method: 5, school: 0, days: [civil(2026, 12, 5)] });
  assert.equal(calls.length, 1);
});

test("خطأ الخادم (429) بيرجع كسبب للأيام، مش رسالة اتصال عامة", async () => {
  globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
  const out = await fetchPrayerWeek({ place, method: 5, school: 0, days: [civil(2026, 12, 4)] });
  assert.ok(out[0] instanceof PrayerApiError);
  assert.match(out[0].message, /429/);
});
