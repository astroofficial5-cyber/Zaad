// الأذان المصري: مش متاح، فمفيش صوت ولا نغمة بديلة، والاختيار والمعاينة معطّلين.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { BUILTIN_ADHANS, findBuiltin, isSilentChoice } from "../lib/builtinAdhan.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("المصري متعرّف كغير متاح، والباقي متاحين", () => {
  assert.equal(findBuiltin("builtin:egypt").available, false);
  for (const k of ["makkah", "madinah", "takbir"]) assert.notEqual(findBuiltin(`builtin:${k}`).available, false);
});

test("اختيار المصري بيتعامل كاختيار صامت، والباقي لأ", () => {
  assert.equal(isSilentChoice("builtin:egypt"), true);
  assert.equal(isSilentChoice("builtin:makkah"), false);
  assert.equal(isSilentChoice(null), false);
  assert.equal(isSilentChoice("local-file-id"), false);
});

test("ملف المصري مش موجود في الموقع", () => {
  assert.equal(existsSync(new URL("../public/audio/adhan/egypt.mp3", import.meta.url)), false);
});

test("التنبيه بيرجع بدون صوت ولا نغمة لما المؤذن المختار المصري", () => {
  const adhan = read("lib/adhan.js");
  assert.ok(adhan.includes("if (item && item.available === false) return Promise.resolve(null);"));
});

test("المعاينة مش بتشتغل للمصري", () => {
  assert.ok(read("lib/audioPreview.js").includes("if (builtin && builtin.available === false)"));
});

test("الاختيار والاستماع معطّلين في الواجهة، والرسالة العربية موجودة", () => {
  const panel = read("components/MuezzinPanel.tsx");
  assert.ok(panel.includes("disabled={unavailable}"));
  assert.ok(panel.includes("غير متاح حالياً، وسيُضاف قريباً."));
});

test("الجدولة على أندرويد بتوقف الصوت للمصري", () => {
  assert.ok(read("components/PrayerTab.tsx").includes("playAudio: settings.playAdhan && !isSilentChoice(settings.muezzinId)"));
});

test("التذييل فيه نسبتي CC BY 3.0 بالروابط الصح", () => {
  const page = read("app/page.tsx");
  assert.ok(page.includes("https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm"));
  assert.ok(page.includes("https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg"));
  assert.ok(page.includes("تسجيل أذان مكة") && page.includes("تسجيل أذان المدينة"));
});

test("SOURCES.txt موجود بالـ sha1 الصح للملفين", () => {
  const src = read("public/audio/adhan/SOURCES.txt");
  assert.ok(src.includes("818becd553dde887095641bd1c86549db44060bc"));
  assert.ok(src.includes("4aa432b9e44804e7d72af4429bd743aa5fa9e3a4"));
  assert.ok(src.includes("License: CC BY 3.0 https://creativecommons.org/licenses/by/3.0/"));
});
