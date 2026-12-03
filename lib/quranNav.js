// تنقل القرآن: السورة السابقة والتالية، وحدود الآيات. دوال خالصة عشان تتختبر.

export const SURAH_COUNT = 114;

/** السورة السابقة والتالية: null لو مفيش (أول سورة أو آخر سورة). */
export function neighbourSurahs(n) {
  return {
    prev: Number.isInteger(n) && n > 1 ? n - 1 : null,
    next: Number.isInteger(n) && n < SURAH_COUNT ? n + 1 : null,
  };
}

/** نص الحفظ "سورة:آية"، ويرجّع null لو القيمة مش صالحة. */
export function parseAyaRef(value) {
  const m = /^(\d+):(\d+)$/.exec(String(value ?? ""));
  if (!m) return null;
  const sura = Number(m[1]);
  const aya = Number(m[2]);
  if (sura < 1 || sura > SURAH_COUNT || aya < 1) return null;
  return { sura, aya };
}

/** بيحدد الآية اللي تتحفظ كعلامة لو المستخدم ضغط "علامة هنا": نفس الآية. */
export function bookmarkValue(sura, aya) {
  return `${sura}:${aya}`;
}
