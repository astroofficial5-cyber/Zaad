// نص الأذكار: لون صريح ومش مخفي، والخط الاحتياطي فيه عربي. وخط القرآن بيتعرض فوراً بـ display: swap.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const quran = readFileSync(new URL("../components/QuranTextTab.tsx", import.meta.url), "utf8");

test(".ayah-text لونه صريح ومفيش قواعد بتخفيه", () => {
  assert.match(css, /\.ayah-text \{[^}]*color: var\(--text\)/);
  assert.ok(!/text-fill-color\s*:\s*transparent/.test(css));
  assert.ok(!/\.ayah-text[^}]*(opacity:\s*0|visibility:\s*hidden)/.test(css));
});

test("خط القرآن: display swap، والخط الاحتياطي عربي", () => {
  assert.ok(quran.includes('{ display: "swap" }'));
  assert.match(css, /--font-text-legacy:\s*"Noto Naskh Arabic"/);
});
