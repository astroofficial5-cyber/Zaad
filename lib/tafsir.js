// التفسير: بيتجاب تفسير السورة كاملة من ملفات JSON ثابتة في spa5k/tafsir_api (رخصة MIT) عبر jsDelivr،
// وبيتخزن محلياً لكل تفسير وسورة عشان يشتغل أوفلاين بعد أول تحميل.
// ملاحظة: شكل ملف السورة متوقع من الفهرس؛ الـ parser بيتقبل أكتر من شكل ويرفض أي شكل تاني بخطأ واضح.

export const TAFSIR_VERSION = "v1.2.3";
export const TAFSIR_EDITIONS = [
  { id: "ar-tafsir-muyassar", label: "التفسير الميسر" },
  { id: "ar-tafsir-as-saadi", label: "تفسير السعدي" },
  { id: "ar-tafsir-ibn-kathir", label: "تفسير ابن كثير" },
];
const TIMEOUT_MS = 12000;

export class TafsirError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind; // network | timeout | bad-response
  }
}

export function tafsirUrl(editionId, surahNumber) {
  if (!TAFSIR_EDITIONS.some((e) => e.id === editionId)) throw new TafsirError("bad-response", "تفسير غير معروف");
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) throw new TafsirError("bad-response", "رقم سورة غير صالح");
  return `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@${TAFSIR_VERSION}/tafsir/${editionId}/${surahNumber}.json`;
}

export function tafsirCacheKey(editionId, surahNumber) {
  return `zaad:tafsir:${TAFSIR_VERSION}:${editionId}:${surahNumber}`;
}

/** بيحوّل الرد لخريطة { رقم الآية: النص }. بيرمي TafsirError لو الشكل مش مفهوم. */
export function parseTafsirSurah(json) {
  const map = {};
  const put = (num, text) => {
    const n = Number(num);
    if (Number.isInteger(n) && n >= 1 && typeof text === "string" && text.trim()) map[n] = text.trim();
  };
  const list = Array.isArray(json) ? json : Array.isArray(json?.ayahs) ? json.ayahs : null;
  if (list) {
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      put(item.ayah ?? item.aya ?? item.number ?? item.verse, item.text ?? item.tafsir ?? item.content);
    }
  } else if (json && typeof json === "object") {
    for (const [k, v] of Object.entries(json)) if (typeof v === "string") put(k, v);
  }
  if (Object.keys(map).length === 0) throw new TafsirError("bad-response", "استجابة التفسير مش متوقعة");
  return map;
}

function readStored(storage, key) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeStored(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    /* التخزين ممتلئ أو مش متاح؛ التفسير بيفضل شغال */
  }
}

/**
 * تفسير سورة: من التخزين الأول، وبعدين الشبكة.
 * deps: { storage, fetcher } عشان الاختبار. بيرجع { map, source: "cache" | "network" }.
 */
export async function getTafsirSurah(editionId, surahNumber, deps = {}) {
  const storage = deps.storage ?? (typeof localStorage !== "undefined" ? localStorage : null);
  const fetcher = deps.fetcher ?? ((url, opts) => fetch(url, opts));
  const key = tafsirCacheKey(editionId, surahNumber);

  const stored = readStored(storage, key);
  if (stored && typeof stored === "object") return { map: stored, source: "cache" };

  const url = tafsirUrl(editionId, surahNumber);
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
  try {
    const res = await fetcher(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) throw new TafsirError("network", `الخادم رجّع خطأ (${res.status})`);
    const map = parseTafsirSurah(await res.json());
    writeStored(storage, key, map);
    return { map, source: "network" };
  } catch (err) {
    if (err instanceof TafsirError) throw err;
    if (err?.name === "AbortError") throw new TafsirError("timeout", "انتهت مهلة الاتصال");
    throw new TafsirError("network", "تعذر تحميل التفسير. تأكد من الاتصال وحاول مرة أخرى.");
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function tafsirErrorMessage(err) {
  return err?.message || "تعذر تحميل التفسير.";
}
