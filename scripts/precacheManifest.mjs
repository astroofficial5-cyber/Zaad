// بناء قائمة الكاش للـ service worker: كل ملف طلعه البناء بيتخزن عشان الموقع يفتح أوفلاين.
// دالة نقية (من غير قراءة ملفات) عشان تتختبر بسهولة.
import { createHash } from "node:crypto";

// الـ service worker نفسه وملف القائمة مش جزء من القائمة
const EXCLUDE = new Set(["sw.js", "precache.json"]);

export const BUILD_PLACEHOLDER = '"__ZAAD_BUILD__"';
export const PRECACHE_PLACEHOLDER = "/*ZAAD_PRECACHE*/[]";

/**
 * entries: [{ path: "relative/posix/path", data: Buffer | string }]
 * يرجّع: { version, urls } — version بصمة من محتوى كل الملفات، و urls مسارات نسبية تبدأ بـ "./".
 */
export function buildPrecacheManifest(entries) {
  const files = entries
    .filter((e) => !EXCLUDE.has(e.path))
    .map((e) => ({ path: e.path, hash: createHash("sha256").update(e.data).digest("hex") }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const version = createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 12);
  const urls = ["./", ...files.map((f) => "./" + f.path.split("/").map(encodeURIComponent).join("/"))];
  return { version, urls };
}

/** بيحط النسخة وقائمة الملفات مكان العلامات في sw.js. لو العلامة مش موجودة بيرمي خطأ عشان البناء يفشل بوضوح. */
export function injectBuild(swSource, manifest) {
  if (!swSource.includes(BUILD_PLACEHOLDER) || !swSource.includes(PRECACHE_PLACEHOLDER)) {
    throw new Error("sw.js: علامات البناء مش موجودة");
  }
  return swSource
    .replace(BUILD_PLACEHOLDER, JSON.stringify(manifest.version))
    .replace(PRECACHE_PLACEHOLDER, JSON.stringify(manifest.urls));
}
