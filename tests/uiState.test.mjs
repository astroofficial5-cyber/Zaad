// حالة الواجهة بعد الريفريش: التبويب، والتمرير، والسورة.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidTab, scrollKey, parseScroll, parseSura, VALID_TABS } from "../lib/uiState.js";

test("التبويبات الصالحة هي الخمسة فقط", () => {
  assert.deepEqual(VALID_TABS, ["prayer", "azkar", "quran", "qibla", "settings"]);
  assert.equal(isValidTab("quran"), true);
  assert.equal(isValidTab("admin"), false);
  assert.equal(isValidTab(null), false);
});

test("مفتاح التمرير لكل تبويب منفصل", () => {
  assert.notEqual(scrollKey("prayer"), scrollKey("quran"));
});

test("التمرير: أرقام صحيحة، والقيم الفاسدة صفر", () => {
  assert.equal(parseScroll("842.7"), 842);
  assert.equal(parseScroll("-5"), 0);
  assert.equal(parseScroll("abc"), 0);
  assert.equal(parseScroll(null), 0);
});

test("السورة المحفوظة: من 1 لـ 114 بس", () => {
  assert.equal(parseSura("18"), 18);
  assert.equal(parseSura("0"), null);
  assert.equal(parseSura("115"), null);
  assert.equal(parseSura("2.5"), null);
  assert.equal(parseSura(null), null);
});
