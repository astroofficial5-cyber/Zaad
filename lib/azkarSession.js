// جلسات الأذكار حسب أوقات الصلاة:
// - أذكار الصباح: الجلسة الجديدة تبدأ بعد المغرب، فالتقدم يتصفّر بعد المغرب.
// - أذكار المساء: الجلسة الجديدة تبدأ بعد العصر، فالتقدم يتصفّر بعد العصر.
// - الأقسام الأخرى (بعد الصلاة، النوم والاستيقاظ): بتتغيّر بتاريخ اليوم.
// المفتاح بيفضل نفس صيغة toDateString() اللي كانت مستخدمة، عشان التقدم المحفوظ لليوم ما يضيعش.
import { addDaysCivil, civilKey } from "./zonedTime.js";

export const SESSION_BOUNDARY = { morning: "Maghrib", evening: "Asr" };

/**
 * مفتاح الجلسة لقسم معين.
 * nowMinutes: الدقايق من بداية اليوم بتوقيت المكان. todayCivil: { y, m, d } لليوم ده بتوقيت المكان.
 * times: { Asr, Maghrib } بالدقايق أو null. لو الوقت مش معروف بنرجع لتاريخ اليوم.
 */
export function sessionDay(sectionId, nowMinutes, todayCivil, times) {
  const boundary = SESSION_BOUNDARY[sectionId];
  const at = boundary && times ? times[boundary] : null;
  const usePrevious = boundary && Number.isFinite(at) && Number.isFinite(nowMinutes) && nowMinutes < at;
  const civil = usePrevious ? addDaysCivil(todayCivil, -1) : todayCivil;
  return new Date(civil.y, civil.m - 1, civil.d).toDateString();
}

/** مفتاح تاريخ ثابت للمقارنة والاختبار. */
export function sessionCivilKey(sectionId, nowMinutes, todayCivil, times) {
  const boundary = SESSION_BOUNDARY[sectionId];
  const at = boundary && times ? times[boundary] : null;
  const usePrevious = boundary && Number.isFinite(at) && Number.isFinite(nowMinutes) && nowMinutes < at;
  return civilKey(usePrevious ? addDaysCivil(todayCivil, -1) : todayCivil);
}
