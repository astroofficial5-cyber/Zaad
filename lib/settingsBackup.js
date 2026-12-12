// تصدير واستيراد إعدادات التطبيق في ملف JSON مقروء.
// الملف ثابت الشكل عبر النسخ: { app, kind, format, exportedAt, data: { "<مفتاح التخزين>": "<القيمة>" } }
// الاستيراد بيتجاهل أي مفتاح مش بتاع التطبيق، وبيقبل مفاتيح جديدة من نسخة أحدث (بتتخزن زي ما هي من غير ما توقف الاستيراد).

export const BACKUP_APP = "zaad";
export const BACKUP_KIND = "settings";
export const BACKUP_FORMAT = 1;

// المفاتيح اللي بتتحفظ: إعدادات الصلاة والمكان والمظهر والخط واختيار المؤذن وحالة الواجهة.
// الكاش (نتائج مواقيت الشهور، نصوص التفسير) وتقدّم أذكار اليوم مش جزء من الإعدادات.
export const KEPT_PREFIXES = ["islamic-app:", "zaad:"];

/** بيرجّع كائن النسخة الاحتياطية من التخزين المحلي. */
export function collectBackup(storage, now = new Date()) {
  const data = {};
  const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (s) {
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i);
      if (typeof key !== "string" || !KEPT_PREFIXES.some((p) => key.startsWith(p))) continue;
      const value = s.getItem(key);
      if (typeof value === "string") data[key] = value;
    }
  }
  return {
    app: BACKUP_APP,
    kind: BACKUP_KIND,
    format: BACKUP_FORMAT,
    exportedAt: now.toISOString(),
    data,
  };
}

/** نص الملف اللي بيتحفظ على الجهاز. */
export function backupToText(backup) {
  return JSON.stringify(backup, null, 2) + "\n";
}

/**
 * بيستورد نسخة احتياطية. بيرجع { ok, applied, skipped, reason }.
 * مفتاح مش معروف (نسخة أحدث) بيتخزن زي ما هو، فما بيكسرش الاستيراد.
 */
export function applyBackup(raw, storage) {
  const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  let obj = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return { ok: false, applied: 0, skipped: 0, reason: "bad-json" };
    }
  }
  if (!obj || typeof obj !== "object" || obj.app !== BACKUP_APP || !obj.data || typeof obj.data !== "object") {
    return { ok: false, applied: 0, skipped: 0, reason: "not-a-backup" };
  }
  if (!s) return { ok: false, applied: 0, skipped: 0, reason: "no-storage" };

  let applied = 0;
  let skipped = 0;
  for (const [key, value] of Object.entries(obj.data)) {
    if (typeof value !== "string" || !KEPT_PREFIXES.some((p) => key.startsWith(p))) {
      skipped++;
      continue;
    }
    try {
      s.setItem(key, value);
      applied++;
    } catch {
      skipped++;
    }
  }
  return { ok: applied > 0, applied, skipped, reason: applied > 0 ? "" : "nothing-applied" };
}

/** اسم الملف المقترح: zaad-settings-2026-12-12.json */
export function backupFileName(now = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `zaad-settings-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}
