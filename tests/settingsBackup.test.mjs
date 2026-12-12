// نسخة احتياطية من الإعدادات: بتجمع إعدادات التطبيق بس، وبترجع تستوردها، وبتتجاهل أي مفتاح غريب.
import { test } from "node:test";
import assert from "node:assert/strict";
import { collectBackup, backupToText, applyBackup, backupFileName, BACKUP_FORMAT } from "../lib/settingsBackup.js";

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

test("التصدير بياخد إعدادات التطبيق وبيسيب الكاش", () => {
  const s = fakeStorage({
    "islamic-app:settings:v2": '{"muezzinId":"builtin:egypt"}',
    "islamic-app:place:v2": '{"city":"Cairo"}',
    "zaad:quran:font": "1.4",
    "zaad:tafsir:edition": "ar.muyassar",
    "other-app:key": "x",
  });
  const b = collectBackup(s, new Date("2026-12-12T10:00:00Z"));
  assert.equal(b.app, "zaad");
  assert.equal(b.format, BACKUP_FORMAT);
  assert.equal(b.exportedAt, "2026-12-12T10:00:00.000Z");
  assert.deepEqual(Object.keys(b.data).sort(), [
    "islamic-app:place:v2",
    "islamic-app:settings:v2",
    "zaad:quran:font",
    "zaad:tafsir:edition",
  ]);
});

test("الملف نص JSON مقروء وثابت الشكل", () => {
  const text = backupToText(collectBackup(fakeStorage({ "zaad:quran:font": "1.2" })));
  assert.ok(text.includes('\n  "app": "zaad"'));
  assert.ok(text.endsWith("}\n"));
  const parsed = JSON.parse(text);
  assert.equal(parsed.data["zaad:quran:font"], "1.2");
});

test("الاستيراد بيرجع الإعدادات زي ما كانت", () => {
  const before = fakeStorage({ "islamic-app:settings:v2": '{"method":4}', "zaad:quran:font": "1.6" });
  const text = backupToText(collectBackup(before));
  const target = fakeStorage();
  const res = applyBackup(text, target);
  assert.equal(res.ok, true);
  assert.equal(res.applied, 2);
  assert.equal(target.getItem("islamic-app:settings:v2"), '{"method":4}');
  assert.equal(target.getItem("zaad:quran:font"), "1.6");
});

test("نسخة أحدث فيها مفاتيح جديدة: بتتخزن وما بتكسرش الاستيراد", () => {
  const target = fakeStorage();
  const res = applyBackup(
    {
      app: "zaad",
      kind: "settings",
      format: 99,
      data: { "zaad:future:setting": "yes", "islamic-app:settings:v2": "{}" },
    },
    target
  );
  assert.equal(res.ok, true);
  assert.equal(res.applied, 2);
  assert.equal(target.getItem("zaad:future:setting"), "yes");
});

test("المفاتيح اللي مش بتاعة التطبيق والقيم الغلط بتتجاهل", () => {
  const target = fakeStorage();
  const res = applyBackup(
    { app: "zaad", data: { "other-app:key": "x", "zaad:quran:font": 12 } },
    target
  );
  assert.equal(res.ok, false);
  assert.equal(res.skipped, 2);
  assert.equal(target.getItem("other-app:key"), null);
});

test("ملف مش بتاع زاد أو JSON بايظ بيرجع خطأ واضح", () => {
  assert.equal(applyBackup("{", fakeStorage()).reason, "bad-json");
  assert.equal(applyBackup({ app: "other", data: {} }, fakeStorage()).reason, "not-a-backup");
  assert.equal(applyBackup({ app: "zaad" }, fakeStorage()).reason, "not-a-backup");
});

test("اسم الملف فيه التاريخ", () => {
  assert.equal(backupFileName(new Date(2026, 11, 12)), "zaad-settings-2026-12-12.json");
});
