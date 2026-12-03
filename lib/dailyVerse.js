// آية اليوم: اختيار ثابت لكل يوم (نفس الآية لكل الأجهزة في نفس اليوم)، من نص القرآن المحلي.

/** مفتاح اليوم YYYY-MM-DD من تاريخ مدني { y, m, d }. */
export function dayIndexSeed(civil) {
  return civil.y * 10000 + civil.m * 100 + civil.d;
}

/** موقع الآية في القائمة الكاملة لليوم ده، بخلط بسيط عشان الآيات المتتالية ما تظهرش بالترتيب. */
export function dailyVerseIndex(civil, total) {
  if (!Number.isInteger(total) || total <= 0) return -1;
  const seed = dayIndexSeed(civil);
  // ضرب بعدد أولي كبير ثم modulo: توزيع مقبول وثابت
  return Math.abs((seed * 2654435761) % total);
}

/** يختار آية اليوم من مصفوفة السور: { sura, aya, text, suraName }. */
export function pickDailyVerse(suras, civil) {
  const flat = [];
  for (const s of suras || []) for (const a of s.ayas || []) flat.push({ sura: s.n, suraName: s.name, aya: a.n, text: a.text });
  const idx = dailyVerseIndex(civil, flat.length);
  return idx < 0 ? null : flat[idx];
}
