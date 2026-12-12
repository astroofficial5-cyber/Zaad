// أول تشغيل جوه التطبيق بيفعّل التنبيهات مرة واحدة، وعلى الويب ما بيغيّرش حاجة.
import { test } from "node:test";
import assert from "node:assert/strict";

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    _map: map,
  };
}

test("أول تشغيل في التطبيق بيفعّل التنبيهات ويكتب العلامة", async () => {
  globalThis.window = { AndroidAdhan: {} };
  const { applyFirstRun, FIRST_RUN_KEY } = await import("../lib/firstRun.js");
  const s = fakeStorage();
  const out = applyFirstRun({ notifications: false, playAdhan: true }, s);
  assert.equal(out.notifications, true);
  assert.equal(out.playAdhan, true);
  assert.equal(s.getItem(FIRST_RUN_KEY), "1");
});

test("بعد كده ما بيرجّعش يفعّلها لو المستخدم قفلها", async () => {
  globalThis.window = { AndroidAdhan: {} };
  const { applyFirstRun, FIRST_RUN_KEY } = await import("../lib/firstRun.js");
  const s = fakeStorage({ [FIRST_RUN_KEY]: "1" });
  const out = applyFirstRun({ notifications: false }, s);
  assert.equal(out.notifications, false);
});

test("على الويب الإعدادات بتفضل زي ما هي", async () => {
  delete globalThis.window;
  const { applyFirstRun } = await import("../lib/firstRun.js");
  const s = fakeStorage();
  const settings = { notifications: false };
  assert.equal(applyFirstRun(settings, s), settings);
  assert.equal(s.getItem("zaad:app:first-run"), null);
});
