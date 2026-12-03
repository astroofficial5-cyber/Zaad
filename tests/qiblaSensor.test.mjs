// القبلة: رسائل المستشعر والمعايرة، من غير تغيير في حساب الاتجاه.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../components/QiblaTab.tsx", import.meta.url), "utf8");

test("فحص دعم مستشعر الاتجاه وعرض رسالة لو مش مدعوم", () => {
  assert.ok(src.includes('"DeviceOrientationEvent" in window'));
  assert.ok(src.includes('setSensor("unsupported")'));
  assert.ok(src.includes("متصفحك ما بيدعمش مستشعر الاتجاه"));
});

test("رسالة المعايرة لو مفيش قراءة بعد المهلة", () => {
  assert.ok(src.includes("}, 2500);"));
  assert.ok(src.includes('setSensor("no-reading")'));
  assert.ok(src.includes("معايرة البوصلة"));
});

test("حساب الاتجاه محليًا وعرض الدرجات", () => {
  assert.ok(src.includes('from "../lib/qibla.js"'));
  assert.ok(src.includes("qiblaDirection(lat, lon)"));
  assert.ok(!src.includes("fetchQiblaDirection"));
  assert.ok(src.includes("{direction.toFixed(1)}° من الشمال الحقيقي"));
});
