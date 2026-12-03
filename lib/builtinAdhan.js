// المؤذنون المدمجين: ملفات صوت ثابتة داخل الموقع (public/audio/adhan/)، ومعرّفها بيبدأ بـ "builtin:".
// الرابط بيتبني من عنوان الصفحة الحالي، فبيشتغل مع /Zaad/ على GitHub Pages ومع غلاف أندرويد.

export const BUILTIN_PREFIX = "builtin:";

export const BUILTIN_ADHANS = [
  { key: "makkah", label: "أذان المسجد الحرام (مكة)", file: "makkah.mp3" },
  { key: "madinah", label: "أذان المسجد النبوي (المدينة)", file: "madinah.mp3" },
  // المصري لسه مش متاح: مش بيطلع منه أي صوت، ومش بيتشغّل بدله نغمة
  { key: "egypt", label: "أذان مصري كلاسيكي", file: "egypt.mp3", available: false },
  { key: "takbir", label: "تكبيرة تنبيه قصيرة", file: "takbir.mp3" },
];

export function builtinId(key) {
  return BUILTIN_PREFIX + key;
}

export function isBuiltinId(id) {
  return typeof id === "string" && id.startsWith(BUILTIN_PREFIX);
}

/** المؤذن المدمج بمعرّفه، أو null لو المعرّف مش معروف. */
export function findBuiltin(id) {
  if (!isBuiltinId(id)) return null;
  return BUILTIN_ADHANS.find((a) => builtinId(a.key) === id) || null;
}

/** اختيار مؤذن موجود في القائمة بس مش متاح، فالتنبيه بيطلع بدون صوت خالص. */
export function isSilentChoice(id) {
  const item = findBuiltin(id);
  return !!item && item.available === false;
}

/** الرابط الكامل للملف بالنسبة لعنوان الصفحة (base). */
export function builtinSrc(item, base) {
  return new URL(`audio/adhan/${item.file}`, base).href;
}
