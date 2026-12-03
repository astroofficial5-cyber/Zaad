import test from "node:test";
import assert from "node:assert/strict";
import { qiblaDirection, KAABA } from "../lib/qibla.js";

test("الكعبة نفسها: الاتجاه غير معرّف ونرجع قيمة صالحة بدون NaN", () => {
  const d = qiblaDirection(KAABA.lat, KAABA.lon);
  assert.ok(d === null || Number.isFinite(d));
});

test("نيويورك: حوالي 58.5 درجة", () => {
  const d = qiblaDirection(40.7128, -74.006);
  assert.ok(Math.abs(d - 58.5) < 0.6, `got ${d}`);
});

test("القاهرة: حوالي 136 درجة", () => {
  const d = qiblaDirection(30.0444, 31.2357);
  assert.ok(Math.abs(d - 136) < 1, `got ${d}`);
});

test("جاكرتا: حوالي 295 درجة", () => {
  const d = qiblaDirection(-6.2088, 106.8456);
  assert.ok(Math.abs(d - 295) < 1, `got ${d}`);
});

test("النتيجة دايمًا في المدى [0, 360)", () => {
  for (let lat = -80; lat <= 80; lat += 20)
    for (let lon = -170; lon <= 170; lon += 35) {
      const d = qiblaDirection(lat, lon);
      assert.ok(d >= 0 && d < 360, `lat ${lat} lon ${lon} -> ${d}`);
    }
});

test("مدخلات غير صالحة بترجع null", () => {
  assert.equal(qiblaDirection(NaN, 0), null);
  assert.equal(qiblaDirection(0, undefined), null);
});
