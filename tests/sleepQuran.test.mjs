// بطاقات القرآن في قسم النوم: النص يطابق بيانات التطبيق (Tanzil) حرفياً، ومواضع الآيات محددة.
import { test } from "node:test";
import assert from "node:assert/strict";
import records from "../content/records/index.json" with { type: "json" };
import quran from "../public/quran/quran-uthmani.json" with { type: "json" };
import sources from "../content/sources.json" with { type: "json" };

const verses = (s, a, b) => {
  const su = quran.suras.find((x) => x.n === s);
  return su.ayas.filter((x) => x.n >= a && x.n <= b).map((x) => x.text).join(" ");
};

const qRecords = records.filter((r) => r.method === "resolved-from-tanzil-data");

test("سجلات القرآن: مصدرها Tanzil المعتمد، وطريقة نقلها من البيانات", () => {
  const tanzil = sources.approvedSources.find((s) => s.id === "tanzil");
  assert.ok(tanzil && tanzil.domainStatus === "verified-by-fetch" && tanzil.domain === "tanzil.net");
  assert.equal(qRecords.length, 2);
  for (const r of qRecords) assert.equal(r.sourceId, "tanzil", r.id);
});

test("نص كل سجل قرآني يطابق بيانات التطبيق حرفياً، بحسب مواضع الآيات", () => {
  for (const r of qRecords) {
    const expected = r.quranRef.map((x) => verses(x.surah, x.from, x.to)).join("\n");
    assert.equal(r.arabicText, expected, r.id);
  }
});

test("المعوذات بثلاث مرات، والآيتان بدون عدد لأن الحديث لا يذكر تكراراً", () => {
  const mu = records.find((r) => r.id === "bukhari-5017-muawwidhat-v1");
  const bq = records.find((r) => r.id === "bukhari-5009-baqara-v1");
  assert.equal(mu.count, 3);
  assert.equal(bq.count, null);
  assert.deepEqual(mu.quranRef.map((x) => x.surah), [112, 113, 114]);
  assert.deepEqual(bq.quranRef, [{ surah: 2, from: 285, to: 286 }]);
});
