// الذكر بدون عدد: الزر بنفس شكل أزرار العدّ، ومفيش عبارة «تمت القراءة».
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../components/AzkarTab.tsx", import.meta.url), "utf8");
test("زر بدون عدد: لا يحمل عبارة تمت القراءة وبنفس تنسيق زر العدّ", () => {
  assert.ok(!src.includes("تمت القراءة"));
  assert.ok(src.includes("اضغط للعدّ"));
  assert.ok(src.includes("minHeight: 64,") && src.includes("fontSize: \"1.25rem\""));
});
