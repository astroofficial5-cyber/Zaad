// جسر اختياري: لو التطبيق شغّال داخل غلاف أندرويد (MainActivity)، window.AndroidAdhan بيكون متاح.
// في الحالة دي التنبيهات بتتجدول في AlarmManager، وملفات الأذان بتتخزن في مساحة التطبيق.
// في المتصفح العادي الدوال دي بترجع قيم آمنة وما بتعملش حاجة.

import { PRAYER_NAMES } from "./time.js";

export function isNative() {
  return typeof window !== "undefined" && typeof window.AndroidAdhan !== "undefined";
}

function parseOr(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function nativeListFiles() {
  if (!isNative()) return [];
  return parseOr(window.AndroidAdhan.listAdhanFiles(), []);
}

export function nativeDeleteFile(id) {
  if (isNative()) window.AndroidAdhan.deleteAdhanFile(id);
}

/** يفتح منتقي الملفات، ويرجع Promise بالـ id للملف الجديد (أو null لو فشل). */
export function nativePickFile() {
  return new Promise((resolve) => {
    if (!isNative()) return resolve(null);
    const before = new Set(nativeListFiles().map((f) => f.id));
    const onChange = () => {
      window.removeEventListener("adhan-files-changed", onChange);
      const added = nativeListFiles().find((f) => !before.has(f.id));
      resolve(added ? added.id : null);
    };
    window.addEventListener("adhan-files-changed", onChange);
    window.AndroidAdhan.pickAdhanFile();
  });
}

export function nativeCanUseExact() {
  return isNative() ? window.AndroidAdhan.canUseExactAlarms() : true;
}

export function nativeRequestNotifications() {
  if (isNative()) window.AndroidAdhan.requestNotificationPermission();
}

/**
 * items: [{ key, at }] بلحظات حقيقية (ms) محسوبة بتوقيت المكان. الحد 10 لأن AndroidAdhan بيعيد الجدولة كاملة.
 */
export function nativeScheduleItems({ items, playAudio, muezzinId }) {
  if (!isNative()) return { ok: false };
  const list = (items || []).slice(0, 70).map(({ key, at }) => ({ key, label: PRAYER_NAMES[key], at }));
  // muezzinId: "builtin:<key>" لمؤذن مدمج، أو معرّف ملف محلي، أو null
  const payload = JSON.stringify({ playAudio, muezzinId: muezzinId ?? null, items: list });
  return parseOr(window.AndroidAdhan.scheduleAdhan(payload), { ok: false });
}

// تشخيص: عدد الأذانات المجدولة فعلاً على الجهاز، وأقرب واحد
export function nativeScheduleInfo() {
  if (!isNative()) return null;
  return parseOr(window.AndroidAdhan.scheduleInfo(), null);
}

// تجربة: أذان واحد بعد دقايق، من غير ما يلغي الجدول الحقيقي
export function nativeTestAdhan({ muezzinId, delayMs = 60000 }) {
  if (!isNative()) return { ok: false };
  return parseOr(
    window.AndroidAdhan.testAdhan(JSON.stringify({ muezzinId: muezzinId ?? null, delayMs })),
    { ok: false }
  );
}

export function nativeCancel() {
  if (isNative()) window.AndroidAdhan.cancelAdhan();
}

// حالة إذن التنبيه الدقيق (أندرويد 12+): من غيره الجدولة بتشتغل بنافذة غير دقيقة
export function nativeExactAlarmGranted() {
  if (!isNative() || typeof window.AndroidAdhan.canUseExactAlarms !== "function") return true;
  try {
    return !!window.AndroidAdhan.canUseExactAlarms();
  } catch {
    return true;
  }
}

export function nativeRequestExactAlarm() {
  if (isNative() && typeof window.AndroidAdhan.requestExactAlarmPermission === "function") {
    window.AndroidAdhan.requestExactAlarmPermission();
  }
}

// استثناء البطارية: من غيره النظام ممكن يوقف جدولة الأذان
export function nativeBatteryExempt() {
  if (!isNative() || typeof window.AndroidAdhan.isIgnoringBatteryOptimizations !== "function") return true;
  try {
    return !!window.AndroidAdhan.isIgnoringBatteryOptimizations();
  } catch {
    return true;
  }
}

export function nativeRequestBatteryExempt() {
  if (isNative() && typeof window.AndroidAdhan.requestIgnoreBatteryOptimizations === "function") {
    window.AndroidAdhan.requestIgnoreBatteryOptimizations();
  }
}

/**
 * نسخة التطبيق وآخر نسخة منشورة وقائمة كل النسخ القديمة.
 * force=false بيستخدم النتيجة المحفوظة في التطبيق (٦ ساعات)، force=true بينزل من GitHub من جديد.
 * بيرجع { currentCode, currentName, latestTag, latestCode, latestDate, url, hasUpdate, releases:[{tag,code,date,url}] } أو null.
 */
export function nativeUpdateInfo(force = false) {
  if (!isNative() || typeof window.AndroidAdhan.checkForUpdate !== "function") return null;
  try {
    return parseOr(window.AndroidAdhan.checkForUpdate(!!force), null);
  } catch {
    return null;
  }
}

// بيفتح رابط من روابط المشروع (تنزيل نسخة أو قائمة النسخ) في المتصفح
export function nativeOpenUrl(url) {
  if (isNative() && typeof window.AndroidAdhan.openUrl === "function") window.AndroidAdhan.openUrl(url);
}

// نسخة احتياطية من الإعدادات: تصدير نص JSON لملف بيختار مكانه المستخدم
export function nativeExportSettings(json) {
  if (isNative() && typeof window.AndroidAdhan.exportSettings === "function") {
    window.AndroidAdhan.exportSettings(json);
  }
}

/** بيفتح اختيار ملف ويرجع نص الملف اللي اتاختار (أو null). */
export function nativeImportSettings() {
  return new Promise((resolve) => {
    if (!isNative() || typeof window.AndroidAdhan.pickSettingsFile !== "function") return resolve(null);
    const onChosen = () => {
      window.removeEventListener("settings-file-chosen", onChosen);
      let text = "";
      try {
        text = window.AndroidAdhan.takeImportedSettings();
      } catch {
        text = "";
      }
      resolve(text || null);
    };
    window.addEventListener("settings-file-chosen", onChosen);
    window.AndroidAdhan.pickSettingsFile();
  });
}
