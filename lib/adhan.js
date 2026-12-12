// تنبيهات الأذان داخل صفحة الويب.
// حدود مهمة: المؤقتات (setTimeout) بتشتغل بس والتبويب مفتوح وغير مجمّد.
// ده مش تنبيه مضمون عند إغلاق التطبيق أو قفل الجهاز. التنبيه الفعلي في الخلفية على أندرويد في طبقة Android المرفقة (AlarmManager).

import { getMuezzinObjectUrl } from "./audioStore.js";
import { findBuiltin, builtinSrc, isBuiltinId, builtinId } from "./builtinAdhan.js";

/**
 * items: [{ key, at }] بلحظات حقيقية (ms). المؤقت بيتحسب من Date.now() وده مستقل عن توقيت الجهاز.
 * بيرجع دالة إلغاء.
 */
export function scheduleAdhanAt(items, onFire) {
  const now = Date.now();
  const timers = (items || [])
    .filter((it) => it.at > now)
    .map((it) => setTimeout(() => onFire(it.key), it.at - now));
  return () => timers.forEach(clearTimeout);
}

/** يرجع "granted" أو "denied" أو "default" أو "unsupported". */
export async function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "default") return Notification.requestPermission();
  return Notification.permission;
}

export async function notifyPrayer({ key, name, playAudio, muezzinId }) {
  // بنستنى ثانية ونص بس عشان نعرف لو الأذان ما اتشغلش، والإشعار يقول السبب
  let problem = null;
  if (playAudio) {
    const outcome = playAdhanSound(muezzinId);
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 1500));
    problem = await Promise.race([outcome, timeout]);
  }
  if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
    try {
      const body = problem ? `حيّ على الصلاة. ${problem}` : "حيّ على الصلاة";
      new Notification(`حان وقت صلاة ${name}`, { body, tag: `prayer-${key}` });
    } catch {
      // بعض المتصفحات بتمنع new Notification، ومش هنوقف الصوت عشانها
    }
  }
  return problem;
}

/** بيرجّع رسالة لو الأذان ما اتشغلش (وبيشغّل نغمة بديلة)، أو null لو اتشغل. */
function playAdhanSound(muezzinId) {
  if (isBuiltinId(muezzinId)) {
    const item = findBuiltin(muezzinId);
    if (item && item.available === false) return Promise.resolve(null); // بدون صوت ولا نغمة
    if (!item) {
      // اختيار غير معروف: بنشغّل الأذان المصري (الافتراضي)، مش نغمة
      return playAdhanSound(builtinId("egypt"));
    }
    return new Promise((resolve) => {
      let settled = false;
      const fail = (msg) => {
        if (settled) return;
        settled = true;
        playTone();
        resolve(msg);
      };
      const audio = new Audio(builtinSrc(item, document.baseURI));
      audio.onerror = () => fail("ملف الأذان غير متاح حالياً، اتشغّلت نغمة التنبيه.");
      audio.play().then(
        () => {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        },
        () => fail("المتصفح منع تشغيل الصوت تلقائياً، اتشغّلت نغمة التنبيه.")
      );
    });
  }
  return playLocalAdhan(muezzinId);
}

async function playLocalAdhan(muezzinId) {
  let url = null;
  if (muezzinId) {
    try {
      url = await getMuezzinObjectUrl(muezzinId);
    } catch {
      url = null;
    }
  }
  if (url) {
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    try {
      await audio.play();
    } catch {
      // المتصفح ممكن يمنع التشغيل التلقائي لو مفيش تفاعل من المستخدم
      URL.revokeObjectURL(url);
    }
    return null;
  }
  // ملف محلي مش موجود (أو مفيش اختيار): بنشغّل الأذان المصري الافتراضي، والنغمة بس لو ده فشل
  return playAdhanSound(builtinId("egypt"));
}

function playTone() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 660;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
    osc.start();
    osc.stop(ctx.currentTime + 2);
    osc.onended = () => ctx.close();
  } catch {
    // لا يوجد صوت متاح
  }
}
