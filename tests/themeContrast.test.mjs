// تباين الثيم الزيتوني والرملي: النص الأساسي والثانوي وزر الأساسي لازم يوصلوا لـ 4.5 على الأقل (WCAG AA).
import { test } from "node:test";
import assert from "node:assert/strict";

function lum(hex) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const pairs = [
  ["فاتح: النص على الخلفية", "#242921", "#F7F3EC"],
  ["فاتح: النص على البطاقة", "#242921", "#FCFBF8"],
  ["فاتح: الثانوي على البطاقة", "#5F6659", "#FCFBF8"],
  ["فاتح: زر الأساسي", "#F7F3EC", "#2F5233"],
  ["داكن: النص على الخلفية", "#EFECE6", "#141311"],
  ["داكن: النص على البطاقة", "#EFECE6", "#1E1C19"],
  ["داكن: الثانوي على البطاقة", "#A39E93", "#1E1C19"],
  ["داكن: زر الأساسي", "#EFECE6", "#4A7550"],
  ["داكن: الروابط على البطاقة", "#9CC3A3", "#1E1C19"],
];

for (const [name, fg, bg] of pairs) {
  test(`تباين ${name} >= 4.5`, () => {
    assert.ok(ratio(fg, bg) >= 4.5, `${name}: ${ratio(fg, bg).toFixed(2)}`);
  });
}
