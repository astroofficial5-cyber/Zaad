// مراجع كل بطاقة في قسم النوم والاستيقاظ: الكتاب والرقم والصحابي، والحكم فقط إن وُجد.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AZKAR_SECTIONS, AZKAR_ITEMS, SECTION_SOURCES } from "../lib/azkarData.js";
import primaryReferences from "../content/primary-references.json" with { type: "json" };

const sleep = AZKAR_SECTIONS.find((s) => s.id === "sleep-wake");

test("قسم النوم والاستيقاظ فيه خمس عشرة بطاقة بالترتيب", () => {
  assert.deepEqual(sleep.itemIds, ["sw-wake-1", "sw-wake-2", "sw-wake-3", "sw-sleep-1", "sw-sleep-2", "sw-sleep-3", "sw-sleep-4", "sw-sleep-5", "sw-sleep-6", "sw-sleep-7", "sw-sleep-8", "sw-sleep-9", "sw-sleep-10", "sw-sleep-11", "sw-sleep-12"]);
  for (const id of sleep.itemIds) assert.ok(AZKAR_ITEMS[id], id);
});

test("لا يُعرض سطر مصدر عام لقسم النوم، والأقسام القديمة ما زالت لها سطور مصدر", () => {
  assert.equal(SECTION_SOURCES["sleep-wake"], null);
  assert.ok(SECTION_SOURCES.morning);
  assert.ok(SECTION_SOURCES.evening);
});

test("كل بطاقة في القسم لها مراجع فيها الكتاب والرقم والصحابي", () => {
  for (const id of sleep.itemIds) {
    const refs = primaryReferences[id]?.refs;
    assert.ok(Array.isArray(refs) && refs.length >= 1, id);
    for (const r of refs) {
      assert.ok(r.book && r.number && r.narrator, id);
    }
  }
});

test("الحكم يُكتب فقط إن وُجد، ولا تخمين في البطاقات الأخرى", () => {
  for (const id of ["sw-wake-1", "sw-sleep-1", "sw-sleep-2", "sw-sleep-3", "sw-sleep-4", "sw-sleep-5", "sw-sleep-7", "sw-sleep-8", "sw-sleep-9"]) {
    for (const r of primaryReferences[id].refs) assert.equal(r.grading, undefined, id);
  }
  const t6 = primaryReferences["sw-sleep-6"].refs;
  assert.equal(t6.length, 2);
  assert.equal(t6[0].number, "3398");
  assert.equal(t6[0].narrator, "حذيفة");
  assert.match(t6[0].grading, /حسن صحيح \(الترمذي\)/);
  assert.equal(t6[1].number, "5045");
  assert.equal(t6[1].narrator, "حفصة");
  assert.match(t6[1].grading, /ثلاث مرار/);
});

test("واجهة البطاقة تعرض الكتاب والرقم والصحابي والحكم، وتخفي سطر حصن القديم عند وجود المراجع", () => {
  const ui = readFileSync(new URL("../components/AzkarTab.tsx", import.meta.url), "utf8");
  assert.match(ui, /الكتاب: \{r\.book\} · الرقم: \{r\.number\} · الصحابي: \{r\.narrator\}/);
  assert.match(ui, /الحكم: \{r\.grading\}/);
  assert.match(ui, /!state\.refs && \(/);
});
