// مواقيت الصلاة والقبلة من Aladhan API.
// كل طلب بيتبعت بتاريخ مدني للمكان (civil) مش تاريخ الجهاز.
// النتيجة بتتخزن محلياً بمفتاح (مكان + تاريخ + طريقة + مذهب) عشان تشتغل أوفلاين لنفس اليوم.
// ملاحظة: الـ endpoints متوقعة من التوثيق؛ التحقق منها يكون من جهاز متصل بالإنترنت.
import { aladhanDate, civilKey } from "./zonedTime.js";
import { PRAYER_KEYS } from "./time.js";

const BASE = "https://api.aladhan.com/v1";
const TIMEOUT_MS = 12000;

export const METHODS = [
  { id: 5, name: "الهيئة المصرية العامة للمساحة" },
  { id: 4, name: "أم القرى (السعودية)" },
  { id: 3, name: "رابطة العالم الإسلامي" },
  { id: 2, name: "ISNA (أمريكا الشمالية)" },
  { id: 1, name: "جامعة العلوم الإسلامية (كراتشي)" },
];

/** خطأ مصنّف عشان الواجهة تعرض رسالة مناسبة. kind: network | bad-response | timeout */
export class PrayerApiError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

function readCache(key) {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // التخزين ممتلئ؛ مش هنوقف التطبيق
  }
}

async function getJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new PrayerApiError("network", `الخادم رجّع خطأ (${res.status})`);
    return await res.json();
  } catch (err) {
    if (err instanceof PrayerApiError) throw err;
    if (err?.name === "AbortError") throw new PrayerApiError("timeout", "الاتصال أخد وقت طويل");
    throw new PrayerApiError("network", "تعذر الاتصال بالإنترنت أو الخدمة غير متاحة");
  } finally {
    clearTimeout(timer);
  }
}

function validateTimings(timings) {
  if (!timings || typeof timings !== "object") return false;
  return PRAYER_KEYS.every((k) => typeof timings[k] === "string" && /^\d{1,2}:\d{2}/.test(timings[k]));
}

/**
 * مواقيت يوم مدني واحد لمكان معين.
 * place: { lat, lon, tz } ، civil: { y, m, d } بتاريخ المكان نفسه.
 * بيرجع { timings, hijri, source: "network"|"cache", fetchedAt, metaTimezone, civil }.
 */
export async function fetchPrayerData({ place, method, school, civil }) {
  const cacheKey = `islamic-app:prayer:${civilKey(civil)}:${place.lat.toFixed(3)}:${place.lon.toFixed(3)}:${method}:${school}`;
  try {
    const url = `${BASE}/timings/${aladhanDate(civil)}?latitude=${place.lat}&longitude=${place.lon}&method=${method}&school=${school}`;
    const json = await getJson(url);
    const timings = json?.data?.timings;
    if (!validateTimings(timings)) throw new PrayerApiError("bad-response", "استجابة الخدمة مش متوقعة");
    const entry = {
      timings,
      hijri: json.data.date?.hijri ?? null,
      fetchedAt: Date.now(),
      metaTimezone: json.data.meta?.timezone ?? null,
      civil,
    };
    writeCache(cacheKey, entry);
    return { ...entry, source: "network" };
  } catch (err) {
    const cached = readCache(cacheKey);
    if (cached && validateTimings(cached.timings)) return { ...cached, source: "cache" };
    throw err instanceof PrayerApiError ? err : new PrayerApiError("network", "تعذر تحميل المواقيت");
  }
}

export async function fetchQiblaDirection(lat, lon) {
  const cacheKey = `islamic-app:qibla:${lat.toFixed(3)}:${lon.toFixed(3)}`;
  try {
    const json = await getJson(`${BASE}/qibla/${lat}/${lon}`);
    const direction = Number(json?.data?.direction);
    if (!Number.isFinite(direction)) throw new PrayerApiError("bad-response", "استجابة القبلة مش متوقعة");
    writeCache(cacheKey, direction);
    return direction;
  } catch (err) {
    const cached = readCache(cacheKey);
    if (typeof cached === "number") return cached;
    throw err instanceof PrayerApiError ? err : new PrayerApiError("network", "تعذر حساب اتجاه القبلة");
  }
}

/**
 * مواقيت أيام متعددة بطلب واحد لكل شهر (Aladhan calendar) بدل طلب لكل يوم.
 * النتيجة بتتخزن لكل شهر في localStorage. بترجع مصفوفة بنفس ترتيب days:
 * كل عنصر إما بيانات يوم، أو PrayerApiError بالسبب الحقيقي لليوم ده.
 */
export async function fetchPrayerWeek({ place, method, school, days }) {
  const months = new Map();
  days.forEach((civil, idx) => {
    const mk = `${civil.y}-${civil.m}`;
    if (!months.has(mk)) months.set(mk, { y: civil.y, m: civil.m, items: [] });
    months.get(mk).items.push({ idx, civil });
  });

  const out = new Array(days.length);
  await Promise.all(
    [...months.values()].map(async (group) => {
      let list;
      try {
        list = await fetchMonthCalendar({ place, method, school, y: group.y, m: group.m });
      } catch (err) {
        group.items.forEach(({ idx }) => (out[idx] = err));
        return;
      }
      group.items.forEach(({ idx, civil }) => {
        const day = list.find((d) => d.day === civil.d);
        if (!day) {
          out[idx] = new PrayerApiError("bad-response", "الخدمة ما رجّعتش يوم ده");
          return;
        }
        out[idx] = { timings: day.timings, hijri: day.hijri, metaTimezone: day.metaTimezone, fetchedAt: Date.now(), civil, source: day.source };
      });
    })
  );
  return out;
}

async function fetchMonthCalendar({ place, method, school, y, m }) {
  const mm = String(m).padStart(2, "0");
  const cacheKey = `islamic-app:calendar:${y}-${mm}:${place.lat.toFixed(3)}:${place.lon.toFixed(3)}:${method}:${school}`;
  const isList = (v) => Array.isArray(v) && v.length > 0;
  // الشهر المخزّن صالح لنفس المكان والطريقة والمذهب، فمفيش داعي لطلب جديد
  const stored = readCache(cacheKey);
  if (isList(stored)) return stored.map((d) => ({ ...d, source: "cache" }));
  try {
    const url = `${BASE}/calendar/${y}/${m}?latitude=${place.lat}&longitude=${place.lon}&method=${method}&school=${school}`;
    const json = await getJson(url);
    const list = (Array.isArray(json?.data) ? json.data : []).map((d) => ({
      day: Number(d?.date?.gregorian?.day),
      timings: d?.timings,
      hijri: d?.date?.hijri ?? null,
      metaTimezone: d?.meta?.timezone ?? null,
    })).filter((d) => Number.isInteger(d.day) && validateTimings(d.timings));
    if (!isList(list)) throw new PrayerApiError("bad-response", "استجابة الخدمة مش متوقعة");
    writeCache(cacheKey, list);
    return list.map((d) => ({ ...d, source: "network" }));
  } catch (err) {
    const cached = readCache(cacheKey);
    if (isList(cached)) return cached.map((d) => ({ ...d, source: "cache" }));
    throw err instanceof PrayerApiError ? err : new PrayerApiError("network", "تعذر تحميل المواقيت");
  }
}
