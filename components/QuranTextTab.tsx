"use client";

import { useEffect, useRef, useState } from "react";
import TafsirSheet from "./TafsirSheet";
import { TAFSIR_EDITIONS } from "../lib/tafsir.js";
import { neighbourSurahs, parseAyaRef, bookmarkValue } from "../lib/quranNav.js";
import { QURAN_OPEN_KEY, parseSura } from "../lib/uiState.js";

// قارئ نص القرآن (الرسم العثماني، رواية حفص) من ملف Tanzil.
// النص يُعرض كما هو بدون أي تعديل. الملف يُحمَّل أول ما يُفتح التبويب.

type Aya = { n: number; text: string; bismillah?: string };
type Sura = { n: number; name: string; ayas: Aya[] };
type QuranData = { meta: { source: string; sourceUrl: string; license: string }; suras: Sura[] };

const SAJDA = "۩"; // علامة سجدة ۩ كما هي في النص

function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

// مفاتيح التخزين المحلي، ومعظمها اختياري: لو التخزين مش متاح، القارئ بيشتغل عادي.
const FONT_KEY = "zaad:quran:font";
const LAST_KEY = "zaad:quran:last";
const LAST_AYA_KEY = "zaad:quran:lastaya"; // بصيغة "سورة:آية"
const EDITION_KEY = "zaad:tafsir:edition";
const FONT_MIN = 1.0;
const FONT_MAX = 2.2;
const FONT_STEP = 0.15;
const FONT_DEFAULT = 1.45;

function readStored(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStored(key: string, value: string) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
    /* التخزين مش متاح: مفيش مشكلة */
  }
}

// تطبيع الاسم للبحث: بيشيل التشكيل وبيوحّد الألف والتاء المربوطة والياء
function normalizeAr(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

export default function QuranTextTab({ hidden }: { hidden: boolean }) {
  const [data, setData] = useState<QuranData | null>(null);
  const [error, setError] = useState(false);
  const [openSura, setOpenSura] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [fontSize, setFontSize] = useState<number>(FONT_DEFAULT);
  const [lastSura, setLastSura] = useState<number | null>(null);
  const [lastAya, setLastAya] = useState<{ sura: number; aya: number } | null>(null);
  // الآية اللي المستخدم هيرجع لها بعد "متابعة": بتتطبق بعد ما السورة تتعرض
  const pendingScroll = useRef<{ sura: number; aya: number } | null>(null);
  // نافذة التفسير: الآية المفتوحة، والتفسير المختار (بيتحفظ للمرة الجاية)
  const [sheetAya, setSheetAya] = useState<number | null>(null);
  const [edition, setEdition] = useState<string>(TAFSIR_EDITIONS[0].id);

  useEffect(() => {
    const f = Number(readStored(FONT_KEY));
    if (f >= FONT_MIN && f <= FONT_MAX) setFontSize(f);
    const l = Number(readStored(LAST_KEY));
    if (Number.isInteger(l) && l >= 1 && l <= 114) setLastSura(l);
    const la = parseAyaRef(readStored(LAST_AYA_KEY));
    if (la) setLastAya(la);
    const ed = readStored(EDITION_KEY);
    if (ed && TAFSIR_EDITIONS.some((e) => e.id === ed)) setEdition(ed);
    // السورة اللي كانت مفتوحة قبل الريفريش بترجع مفتوحة (من غير ما تضيف خطوة في التاريخ)
    const open = parseSura(readStored(QURAN_OPEN_KEY));
    if (open !== null) setOpenSura(open);
  }, []);

  // حفظ السورة المفتوحة (أو مسحها عند الإغلاق). بيتنادى من الأماكن اللي بتفتح وتقفل
  function persistOpen(n: number | null) {
    try {
      if (typeof localStorage === "undefined") return;
      if (n === null) localStorage.removeItem(QURAN_OPEN_KEY);
      else localStorage.setItem(QURAN_OPEN_KEY, String(n));
    } catch {
      /* التخزين مش متاح: مفيش مشكلة */
    }
  }

  // حفظ آخر آية ظاهرة أثناء القراءة، وإرجاع المستخدم لها عند "متابعة"
  // زر الرجوع وأنا جوه سورة: يقفل السورة ويرجع للقائمة
  useEffect(() => {
    if (openSura === null || typeof window === "undefined") return;
    const onPop = (e: PopStateEvent) => {
      const st = e.state as { zaadQuran?: number } | null;
      if (!st || !st.zaadQuran) {
        setOpenSura(null);
        persistOpen(null);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [openSura]);

  useEffect(() => {
    if (openSura === null || typeof window === "undefined") return;
    const pending = pendingScroll.current;
    if (pending && pending.sura === openSura) {
      const el = document.querySelector(`[data-aya="${pending.aya}"]`);
      if (el) (el as HTMLElement).scrollIntoView({ block: "start" });
      pendingScroll.current = null;
    }
    let timer: number | null = null;
    const save = () => {
      timer = null;
      const nodes = document.querySelectorAll<HTMLElement>(`[data-sura="${openSura}"][data-aya]`);
      let found: number | null = null;
      nodes.forEach((el) => {
        if (el.getBoundingClientRect().top <= 140) found = Number(el.dataset.aya);
      });
      if (found !== null) {
        const value = { sura: openSura, aya: found };
        setLastAya(value);
        writeStored(LAST_AYA_KEY, `${openSura}:${found}`);
      }
    };
    const onScroll = () => {
      if (timer === null) timer = window.setTimeout(save, 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [openSura]);

  function continueReading() {
    if (lastAya) {
      pendingScroll.current = lastAya;
      openSuraAt(lastAya.sura);
    } else if (lastSura !== null) {
      openSuraAt(lastSura);
    }
  }

  // علامة هنا: بتحفظ الآية كموضع للاستئناف، وبتظهر في بطاقة "أكمل القراءة"
  function saveBookmark(sura: number, aya: number) {
    setLastAya({ sura, aya });
    writeStored(LAST_AYA_KEY, bookmarkValue(sura, aya));
    setLastSura(sura);
    writeStored(LAST_KEY, String(sura));
  }

  function chooseEdition(id: string) {
    setEdition(id);
    writeStored(EDITION_KEY, id);
  }

  function changeFont(delta: number) {
    setFontSize((prev) => {
      const next = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round((prev + delta) * 100) / 100));
      writeStored(FONT_KEY, String(next));
      return next;
    });
  }

  // فتح السورة خطوة في التاريخ، والرجوع منها يرجّع للقائمة
  function openSuraAt(n: number) {
    try {
      window.history.pushState({ zaadTab: "quran", zaadQuran: n }, "");
    } catch {
      /* مفيش تاريخ */
    }
    setOpenSura(n);
    persistOpen(n);
    setLastSura(n);
    writeStored(LAST_KEY, String(n));
    // السورة الجديدة تبدأ من أولها، إلا لو فيه موضع للاستئناف (الـ effect بيتعامل معاه)
    if (typeof window !== "undefined" && !pendingScroll.current) window.scrollTo({ top: 0 });
  }

  // خط Amiri Quran (OFL 1.1) لنص الآيات فقط. الملف جنب الموقع في public/fonts.
  useEffect(() => {
    if (typeof FontFace === "undefined" || typeof document === "undefined") return;
    // display: swap: النص يظهر فوراً بالاحتياطي لحد ما الخط يتحمل، بدل ما يختفي (auto بيخبي النص لحد 3 ثواني)
    const face = new FontFace("AmiriQuranTanzil", "url(./fonts/AmiriQuran-Regular.ttf)", { display: "swap" });
    face
      .load()
      .then((loaded) => document.fonts.add(loaded))
      .catch(() => {
        /* لو الخط ما اتحملش، النص بيتعرض بالخط الاحتياطي */
      });
  }, []);

  useEffect(() => {
    if (hidden || data || error) return;
    fetch("./quran/quran-uthmani.json")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((d: QuranData) => setData(d))
      .catch(() => setError(true));
  }, [hidden, data, error]);

  if (hidden) return null;

  if (error) {
    return (
      <section className="card">
        <p className="muted">تعذّر تحميل نص القرآن. حاول تحديث الصفحة.</p>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="card">
        <p className="muted">جاري تحميل النص…</p>
      </section>
    );
  }

  const sura = openSura === null ? null : data.suras.find((s) => s.n === openSura) ?? null;

  return (
    <section>
      {sura ? (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button
              type="button"
              onClick={() => {
                // لو السورة اتفتحت كخطوة، الرجوع بيقفلها عن طريق popstate
                if (window.history.state && window.history.state.zaadQuran) window.history.back();
                else {
                  setOpenSura(null);
                  persistOpen(null);
                }
              }}
              className="ghost quran-tool"
              style={{ flex: 2 }}
            >
              رجوع إلى السور
            </button>
            <button
              type="button"
              onClick={() => changeFont(-FONT_STEP)}
              disabled={fontSize <= FONT_MIN}
              aria-label="تصغير الخط"
              className="ghost quran-tool"
              style={{ flex: 1 }}
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => changeFont(FONT_STEP)}
              disabled={fontSize >= FONT_MAX}
              aria-label="تكبير الخط"
              className="ghost quran-tool"
              style={{ flex: 1 }}
            >
              A+
            </button>
          </div>
          <h2 style={{ textAlign: "center", margin: "4px 0 12px" }}>
            سورة {sura.name} <span className="muted">({toArabicDigits(sura.ayas.length)} آية)</span>
          </h2>
          {sura.ayas[0]?.bismillah && (
            <p className="quran-text quran-verses" style={{ textAlign: "center", margin: "0 0 14px" }}>
              {sura.ayas[0].bismillah}
            </p>
          )}
          <div className="card quran-text quran-verses" style={{ lineHeight: 2.2, fontSize: `${fontSize}rem` }}>
            {sura.ayas.map((a) => (
              <span
                key={a.n}
                className="quran-aya"
                data-sura={sura.n}
                data-aya={a.n}
                onClick={() => setSheetAya(a.n)}
                title="اضغط لعرض التفسير"
              >
                {a.text}
                <span className="quran-num" aria-hidden="true"> ﴿{toArabicDigits(a.n)}﴾ </span>
              </span>
            ))}
          </div>
          {(() => {
            const nb = neighbourSurahs(sura.n);
            return (
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="ghost quran-tool"
                  style={{ flex: 1 }}
                  disabled={nb.prev === null}
                  onClick={() => nb.prev !== null && openSuraAt(nb.prev)}
                >
                  السورة السابقة{nb.prev !== null ? `: ${data.suras[nb.prev - 1].name}` : ""}
                </button>
                <button
                  type="button"
                  className="ghost quran-tool"
                  style={{ flex: 1 }}
                  disabled={nb.next === null}
                  onClick={() => nb.next !== null && openSuraAt(nb.next)}
                >
                  السورة التالية{nb.next !== null ? `: ${data.suras[nb.next - 1].name}` : ""}
                </button>
              </div>
            );
          })()}
          {sheetAya !== null && sura.ayas.find((a) => a.n === sheetAya) && (
            <TafsirSheet
              open
              suraNumber={sura.n}
              suraName={sura.name}
              ayaNumber={sheetAya}
              ayaText={sura.ayas.find((a) => a.n === sheetAya)!.text}
              edition={edition}
              onEditionChange={chooseEdition}
              onClose={() => setSheetAya(null)}
              onBookmark={() => {
                saveBookmark(sura.n, sheetAya);
                setSheetAya(null);
              }}
            />
          )}
        </>
      ) : (
        <>
          <h2 style={{ textAlign: "center", margin: "4px 0 12px" }}>السور</h2>
          {lastSura !== null && (
            <button
              type="button"
              className="ghost full"
              onClick={continueReading}
              style={{ marginBottom: 10 }}
            >
              أكمل القراءة: سورة {data.suras[(lastAya ? lastAya.sura : lastSura) - 1]?.name}
              {lastAya ? ` - آية ${toArabicDigits(lastAya.aya)}` : ""}
            </button>
          )}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم السورة أو رقمها"
            aria-label="بحث في السور"
            className="search-input"
            style={{ marginBottom: 10 }}
          />
          <ul className="quran-list" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {data.suras
              .filter((s) => {
                const q = normalizeAr(query);
                if (!q) return true;
                if (/^\d+$/.test(q)) return String(s.n) === q;
                return normalizeAr(s.name).includes(q);
              })
              .map((s) => (
              <li key={s.n}>
                <button
                  type="button"
                  onClick={() => openSuraAt(s.n)}
                  className="list-row"
                >
                  <span className="list-num">{toArabicDigits(s.n)}</span>
                  <span className="list-title">سورة {s.name}</span>
                  <span className="list-meta">{toArabicDigits(s.ayas.length)} آية</span>
                  <span className="list-chev" aria-hidden="true">‹</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="muted" style={{ fontSize: "0.85rem", marginTop: 16, textAlign: "center" }}>
        نص القرآن: {data.meta.source} —{" "}
        <a href={data.meta.sourceUrl} target="_blank" rel="noopener noreferrer">
          tanzil.net
        </a>
        <br />
        الرسم العثماني، رواية حفص. الترخيص: {data.meta.license}.
        <br />
        الخط: Amiri Quran (
        <a href="./fonts/OFL-AmiriQuran.txt" target="_blank" rel="noopener noreferrer">
          SIL OFL 1.1
        </a>
        ).
      </p>
    </section>
  );
}
