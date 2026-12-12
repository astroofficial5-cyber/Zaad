// أول تشغيل جوه التطبيق: بنفعّل التنبيهات تلقائياً، لأن الأذان والتطبيق مقفول هو سبب وجود التطبيق.
// على الويب ما بنغيّرش أي إعداد. العلامة بتتكتب مرة واحدة، فلو المستخدم قفل التنبيهات بعدها ما بنرجّعش نفعّلها.
import { isNative } from "./nativeBridge.js";

export const FIRST_RUN_KEY = "zaad:app:first-run";

export function applyFirstRun(settings, storage) {
  const s = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!s || !isNative()) return settings;
  try {
    if (s.getItem(FIRST_RUN_KEY)) return settings;
    s.setItem(FIRST_RUN_KEY, "1");
  } catch {
    return settings;
  }
  return { ...settings, notifications: true };
}
