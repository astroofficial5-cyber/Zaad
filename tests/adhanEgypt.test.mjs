// الأذان المصري: ملف مدمج في الموقع، ومختار كصوت افتراضي، وآلية "غير متاح" لسه موجودة.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { BUILTIN_ADHANS, findBuiltin, isSilentChoice, builtinId } from "../lib/builtinAdhan.js";
import { DEFAULT_SETTINGS, sanitizeSettings } from "../lib/settings.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("المصري متاح بملف مدمج في الموقع", () => {
  const item = findBuiltin("builtin:egypt");
  assert.equal(item.label, "الأذان المصري");
  assert.equal(item.file, "adhan-masri.mp3");
  assert.notEqual(item.available, false);
  const path = new URL("../public/audio/adhan/adhan-masri.mp3", import.meta.url);
  assert.equal(existsSync(path), true);
  assert.ok(statSync(path).size > 1000000);
});

test("مفيش مؤذن صامت في القائمة الحالية", () => {
  for (const a of BUILTIN_ADHANS) assert.notEqual(a.available, false);
  assert.equal(isSilentChoice("builtin:egypt"), false);
  assert.equal(isSilentChoice("builtin:makkah"), false);
  assert.equal(isSilentChoice(null), false);
  assert.equal(isSilentChoice("local-file-id"), false);
});

test("الأذان المصري هو الافتراضي، وأي قيمة فاضية بترجع له", () => {
  assert.equal(DEFAULT_SETTINGS.muezzinId, builtinId("egypt"));
  assert.equal(sanitizeSettings({}).muezzinId, "builtin:egypt");
  assert.equal(sanitizeSettings(null).muezzinId, "builtin:egypt");
  assert.equal(sanitizeSettings({ muezzinId: null }).muezzinId, "builtin:egypt");
  assert.equal(sanitizeSettings({ muezzinId: "builtin:makkah" }).muezzinId, "builtin:makkah");
});

test("آلية المؤذن غير المتاح لسه موجودة للاستخدام بعدين", () => {
  assert.ok(read("lib/adhan.js").includes("if (item && item.available === false) return Promise.resolve(null);"));
  assert.ok(read("lib/audioPreview.js").includes("if (builtin && builtin.available === false)"));
  assert.ok(read("components/MuezzinPanel.tsx").includes("disabled={unavailable}"));
});

test("الجدولة على أندرويد بتستخدم الصوت المدمج المختار", () => {
  assert.ok(read("components/PrayerTab.tsx").includes("playAudio: settings.playAdhan && !isSilentChoice(settings.muezzinId)"));
});

test("التذييل فيه نسبتي CC BY 3.0 بالروابط الصح", () => {
  const page = read("app/page.tsx");
  assert.ok(page.includes("https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm"));
  assert.ok(page.includes("https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg"));
  assert.ok(page.includes("تسجيل أذان مكة") && page.includes("تسجيل أذان المدينة"));
});

test("SOURCES.txt فيه الـ sha1 للملفين وبند الأذان المصري", () => {
  const src = read("public/audio/adhan/SOURCES.txt");
  assert.ok(src.includes("818becd553dde887095641bd1c86549db44060bc"));
  assert.ok(src.includes("4aa432b9e44804e7d72af4429bd743aa5fa9e3a4"));
  assert.ok(src.includes("License: CC BY 3.0 https://creativecommons.org/licenses/by/3.0/"));
  assert.ok(src.includes("adhan-masri.mp3"));
});
