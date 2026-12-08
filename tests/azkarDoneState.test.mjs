// الذكر المكتمل: الزر بيفضل واضح (من غير خفض الشفافية اللي بيضعف النص على الأخضر).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../components/AzkarTab.tsx", import.meta.url), "utf8");

test("الزر المكتمل بيتعرض بشفافية كاملة", () => {
  assert.ok(src.includes("count >= target ? { opacity: 1, cursor: \"default\" } : {}"));
});
