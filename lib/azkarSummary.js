// ملخص إنجاز الأذكار: كام ذكر خلص من إجمالي القسم، ونسبة التعبئة لكل عدّاد.
// target = عدد المرات المطلوبة؛ null يعني ذكر بدون عدد (يكفي ضغطة واحدة).

/** نسبة التعبئة للعدّاد من 0 إلى 100. */
export function fillPercent(count, target) {
  if (target === null || target === undefined) return count >= 1 ? 100 : 0;
  if (!(target > 0)) return 0;
  return Math.max(0, Math.min(100, Math.round((count / target) * 100)));
}

/** الذكر مكتمل لما العدّ يوصل للهدف (أو ضغطة واحدة للذكر بدون عدد). */
export function isDone(count, target) {
  return fillPercent(count, target) >= 100;
}

/** items: [{ count, target }]. بيرجّع عدد المكتمل والإجمالي والنسبة. */
export function summarize(items) {
  const total = items.length;
  const done = items.filter((it) => isDone(it.count ?? 0, it.target ?? null)).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}
