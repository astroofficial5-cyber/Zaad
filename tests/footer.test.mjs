// التذييل: مصدر القرآن، ومصدر المواقيت، وإن الإعدادات محلية.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
test("التذييل بيذكر tanzil.net والمواقيت والتخزين المحلي", () => {
  assert.ok(page.includes('href="https://tanzil.net"'));
  assert.ok(page.includes("Aladhan API"));
  assert.ok(page.includes("تُخزَّن على جهازك فقط"));
});
