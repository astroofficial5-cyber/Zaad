// حالة الواجهة اللي بتفضل بعد الريفريش: التبويب، وموضع التمرير، والسورة المفتوحة.
export const TAB_KEY = "zaad:ui:tab";
export const QURAN_OPEN_KEY = "zaad:ui:quran-open";
export const VALID_TABS = ["prayer", "azkar", "quran", "qibla", "settings"];

export function isValidTab(id) {
  return typeof id === "string" && VALID_TABS.includes(id);
}

export function scrollKey(tab) {
  return `zaad:ui:scroll:${tab}`;
}

/** موضع التمرير المحفوظ: رقم صحيح لا يقل عن صفر، وغير كده 0. */
export function parseScroll(raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** رقم سورة محفوظ: من 1 لـ 114، وغير كده null. */
export function parseSura(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 114 ? n : null;
}
