// التفسير: رابط jsDelivr، وتحليل الشكل، والتخزين المحلي، والخطأ الواضح.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tafsirUrl, tafsirCacheKey, parseTafsirSurah, getTafsirSurah, TafsirError, TAFSIR_EDITIONS } from "../lib/tafsir.js";

function memStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
}

test("رابط jsDelivr للسورة بالإصدار المثبّت", () => {
  assert.equal(
    tafsirUrl("ar-tafsir-muyassar", 1),
    "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/ar-tafsir-muyassar/1.json"
  );
});

test("تفسير غير معروف أو سورة خارج النطاق بيترفض", () => {
  assert.throws(() => tafsirUrl("unknown", 1), TafsirError);
  assert.throws(() => tafsirUrl("ar-tafsir-muyassar", 0), TafsirError);
  assert.throws(() => tafsirUrl("ar-tafsir-muyassar", 115), TafsirError);
});

test("الإصدارات الثلاثة المطلوبة موجودة", () => {
  const ids = TAFSIR_EDITIONS.map((e) => e.id);
  assert.deepEqual(ids, ["ar-tafsir-muyassar", "ar-tafsir-as-saadi", "ar-tafsir-ibn-kathir"]);
});

test("تحليل الشكل: مصفوفة بحقول مختلفة، وكائن بمفاتيح أرقام", () => {
  assert.deepEqual(parseTafsirSurah([{ ayah: 1, text: " الحمد لله " }, { ayah: 2, text: "الرحمن" }]), { 1: "الحمد لله", 2: "الرحمن" });
  assert.deepEqual(parseTafsirSurah({ ayahs: [{ number: 3, tafsir: "x" }] }), { 3: "x" });
  assert.deepEqual(parseTafsirSurah({ "4": "y", name: "ignored" }), { 4: "y" });
});

test("شكل غير مفهوم بيرجّع رسالة خطأ واضحة", () => {
  assert.throws(() => parseTafsirSurah({ foo: 1 }), (e) => e instanceof TafsirError && e.kind === "bad-response");
  assert.throws(() => parseTafsirSurah(null), TafsirError);
});

test("التخزين: الشبكة أول مرة، والتخزين بعدها بدون طلب", async () => {
  const storage = memStore();
  let calls = 0;
  const fetcher = async () => {
    calls++;
    return { ok: true, status: 200, json: async () => [{ ayah: 1, text: "تفسير" }] };
  };
  const first = await getTafsirSurah("ar-tafsir-muyassar", 1, { storage, fetcher });
  assert.equal(first.source, "network");
  const second = await getTafsirSurah("ar-tafsir-muyassar", 1, { storage, fetcher });
  assert.equal(second.source, "cache");
  assert.equal(calls, 1);
  assert.ok(storage._m.has(tafsirCacheKey("ar-tafsir-muyassar", 1)));
});

test("خطأ الخادم بيظهر كسبب واضح، ومفيش تخزين لنتيجة فاشلة", async () => {
  const storage = memStore();
  const fetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
  await assert.rejects(() => getTafsirSurah("ar-tafsir-as-saadi", 2, { storage, fetcher }), (e) => e.kind === "network" && /503/.test(e.message));
  assert.equal(storage._m.size, 0);
});
