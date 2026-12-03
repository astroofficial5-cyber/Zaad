// ملخص الأذكار: التعبئة، والاكتمال، والإجمالي.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fillPercent, isDone, summarize } from "../lib/azkarSummary.js";

test("التعبئة: نسبة من العدد المطلوب، وبتتقفل عند 0 و100", () => {
  assert.equal(fillPercent(0, 10), 0);
  assert.equal(fillPercent(5, 10), 50);
  assert.equal(fillPercent(12, 10), 100);
  assert.equal(fillPercent(3, 0), 0);
});

test("ذكر بدون عدد: ضغطة واحدة تكفي", () => {
  assert.equal(fillPercent(0, null), 0);
  assert.equal(fillPercent(1, null), 100);
  assert.equal(isDone(1, null), true);
});

test("الاكتمال: لما العدّ يوصل للهدف", () => {
  assert.equal(isDone(9, 10), false);
  assert.equal(isDone(10, 10), true);
});

test("ملخص القسم: أنجزت 2 من 4 = 50%", () => {
  const items = [
    { count: 3, target: 3 },
    { count: 1, target: 5 },
    { count: 1, target: null },
    { count: 0, target: 2 },
  ];
  assert.deepEqual(summarize(items), { done: 2, total: 4, percent: 50 });
});

test("قسم فاضي: صفر", () => {
  assert.deepEqual(summarize([]), { done: 0, total: 0, percent: 0 });
});
