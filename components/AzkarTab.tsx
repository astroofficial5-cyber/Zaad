"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { readProgress, resetProgress, writeProgress } from "../lib/azkarProgress.js";
import { AZKAR_SECTIONS, SECTION_SOURCES } from "../lib/azkarData.js";
import { getAzkarState } from "../lib/approvedContent.js";
import { summarize, fillPercent } from "../lib/azkarSummary.js";
import { sessionDay } from "../lib/azkarSession.js";
import { civilIn } from "../lib/zonedTime.js";

// حدث بيتبعت بعد كل تغيير في العدّاد، عشان ملخص القسم يتحدث
const PROGRESS_EVENT = "zaad:azkar-progress";
import AzkarCandidates, { CANDIDATES_ENABLED, CANDIDATES_TAB_LABEL } from "./AzkarCandidatesRuntime";

// أرقام عربية عشان العدّاد يتقري صح في الاتجاه العربي
function toArDigits(n: number): string {
  return String(n);
}

// العدّاد بيتخزن لكل جلسة، وبيشتغل بس على نص معتمد
function todayKey() {
  return new Date().toDateString();
}

// أوقات اليوم اللي بيكتبها تبويب الصلاة (المكان والتاريخ والعصر والمغرب)، أو null لو مش متاحة
function readTodayPrayer(): { tz: string; civil: { y: number; m: number; d: number }; times: { Asr: number | null; Maghrib: number | null } } | null {
  try {
    const raw = localStorage.getItem("zaad:prayer:today");
    const v = raw ? JSON.parse(raw) : null;
    if (!v || typeof v.tz !== "string" || !v.civil || !Number.isInteger(v.civil.y)) return null;
    return v;
  } catch {
    return null;
  }
}

// مفتاح جلسة القسم الآن: الصباح يبدأ جلسة جديدة بعد المغرب، والمساء بعد العصر
function dayFor(sectionId: string): string {
  const info = readTodayPrayer();
  if (!info) return todayKey();
  const p = civilIn(info.tz, Date.now());
  return sessionDay(sectionId, p.hh * 60 + p.mm, info.civil, info.times);
}

const CANDIDATES_TAB = "candidates";

// الأقسام اللي فيها البند (عشان القيمة القديمة ما تتنسخش لقسم غير محسوم)
function sectionsOf(id: string): string[] {
  return AZKAR_SECTIONS.filter((s) => s.itemIds.includes(id)).map((s) => s.id);
}

export default function AzkarTab({ hidden }: { hidden: boolean }) {
  const [sectionId, setSectionId] = useState<string>(AZKAR_SECTIONS[0].id);
  const showCandidates = CANDIDATES_ENABLED && sectionId === CANDIDATES_TAB;
  const section = AZKAR_SECTIONS.find((s) => s.id === sectionId) ?? AZKAR_SECTIONS[0];
  const source = SECTION_SOURCES[section.id];
  const approvedIds = section.itemIds.filter((id) => getAzkarState(id).status === "approved");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    window.addEventListener(PROGRESS_EVENT, onChange);
    // كل دقيقة: عشان لو المغرب أو العصر عدّى والقسم اتغير مفتاحه، الأرقام تتحدث
    const timer = window.setInterval(onChange, 60000);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, onChange);
      window.clearInterval(timer);
    };
  }, []);
  // ملخص القسم: كل ذكر معتمد وعدّاده المحفوظ لليوم (tick بيخلي الحساب يتجدد بعد الضغط)
  const summary = useMemo(() => {
    void tick;
    const items = approvedIds.map((id) => {
      const st = getAzkarState(id);
      let count = 0;
      try {
        count = readProgress(localStorage, dayFor(section.id), section.id, id, sectionsOf(id));
      } catch {
        count = 0;
      }
      return { count, target: st.count ?? null };
    });
    return summarize(items);
  }, [tick, approvedIds.join("|"), section.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section hidden={hidden} aria-label="الأذكار">
      <div className="nav-sub">
        {AZKAR_SECTIONS.map((s) => (
          <button
            key={s.id}
            className={!showCandidates && s.id === sectionId ? "chip active" : "chip"}
            onClick={() => setSectionId(s.id)}
          >
            {s.title}
          </button>
        ))}
        {CANDIDATES_ENABLED && (
          <button
            className={showCandidates ? "chip active" : "chip"}
            onClick={() => setSectionId(CANDIDATES_TAB)}
          >
            {CANDIDATES_TAB_LABEL}
          </button>
        )}
      </div>

      {showCandidates ? (
        <AzkarCandidates />
      ) : (
        <>
          {approvedIds.length === 0 ? (
            <div className="card">
              <p style={{ margin: 0 }}>
                أذكار هذا القسم لم تُضف بعد من مصدر معتمد. سيظهر هنا فور اعتماد نصوصه.
              </p>
            </div>
          ) : (
            <>
              <p className="muted" style={{ margin: "0 0 10px" }}>
                مختارات من الأذكار، وليست كل أذكار القسم. المرجع أسفل كل ذكر هو كتاب الحديث ورقمه.
              </p>
              {approvedIds.length > 0 && (
                <div className="azkar-summary" aria-label={`أنجزت ${summary.done} من ${summary.total}`}>
                  <p style={{ margin: "0 0 6px", fontWeight: 600 }}>
                    أنجزت {toArDigits(summary.done)} من {toArDigits(summary.total)}
                  </p>
                  <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.percent}>
                    <div className="progress-fill" style={{ width: `${summary.percent}%` }} />
                  </div>
                </div>
              )}
              {approvedIds.map((id) => (
                <AzkarItem key={id} itemId={id} sectionId={section.id} day={dayFor(section.id)} />
              ))}
            </>
          )}

          {source && (
            <details className="card">
              <summary>تفاصيل الجمع والتحقق</summary>
              <p className="muted" style={{ margin: "8px 0 6px" }}>
                <strong>المصدر:</strong> {source.title}
              </p>
              <p className="muted" style={{ margin: "0 0 6px" }}>{source.note}</p>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                فتح الصفحة الأصلية
              </a>
              <p className="muted">المؤلف: سعيد بن علي بن وهف القحطاني. المرجع هو الكتاب، والنسخة الرقمية من رسالة الحرمين.</p>
            </details>
          )}
        </>
      )}
    </section>
  );
}

// نسخ أو مشاركة الذكر مع مرجعه. المشاركة بتستخدم Web Share API، ولو مش متاح بننسخ.
async function shareText(text: string | null, reference: string | undefined, mode: "copy" | "share") {
  if (!text) return;
  const body = reference ? `${text}\n\n${reference}` : text;
  try {
    if (mode === "share" && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ text: body });
      return;
    }
    await navigator.clipboard.writeText(body);
  } catch {
    /* المستخدم ألغى المشاركة، أو المتصفح مش بيسمح بالنسخ */
  }
}

function AzkarItem({ itemId, sectionId, day }: { itemId: string; sectionId: string; day: string }) {
  const state = getAzkarState(itemId);
  const [count, setCount] = useState(0);
  const approved = state.status === "approved";

  useEffect(() => {
    if (!approved) return;
    try {
      setCount(readProgress(localStorage, day, sectionId, itemId, sectionsOf(itemId)));
    } catch {
      setCount(0);
    }
  }, [itemId, sectionId, approved, day]);

  // التصفير بالضغط المطوّل (ثانية) عشان ما يحصلش بالخطأ.
  // الـhooks لازم تتعرّف قبل أي return شرطي.
  const resetTimer = useRef<number | null>(null);
  const [resetHint, setResetHint] = useState(false);

  if (!approved) return null;

  // بدون عدد (count = null): زر واحد بنفس شكل أزرار العدّ، يتبدّل بين تم ولم يُذكر
  const noCount = state.count === null;

  const bump = () => {
    const next = noCount ? (count >= 1 ? 0 : 1) : Math.min(count + 1, state.count);
    setCount(next);
    try {
      writeProgress(localStorage, day, sectionId, itemId, next);
    } catch {
      // التخزين مش متاح؛ العداد بيفضل شغال لحد ما الصفحة تتقفل
    }
    window.dispatchEvent(new Event(PROGRESS_EVENT));
    if (noCount) return; // بدون عدد: مفيش اهتزاز اكتمال مرتبط بعدد
    // اهتزاز خفيف عند كل ضغطة، واهتزاز مميز عند الاكتمال (لو الجهاز بيدعمه)
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(next >= state.count ? [60, 40, 60] : 15);
      }
    } catch {
      /* الاهتزاز مش مدعوم */
    }
  };

  const reset = () => {
    setCount(0);
    try {
      resetProgress(localStorage, day, sectionId, itemId);
    } catch {
      // مفيش تخزين متاح
    }
    window.dispatchEvent(new Event(PROGRESS_EVENT));
  };

  const startLongPress = () => {
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => {
      reset();
      resetTimer.current = null;
      setResetHint(false);
    }, 1000);
  };
  const cancelLongPress = () => {
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = null;
  };

  return (
    <div className="card">
      <p className="ayah-text" style={state.text?.includes("\n") ? { whiteSpace: "pre-line" } : undefined}>{state.text}</p>
      {state.refs && (
        <div className="citation" style={{ margin: "0 0 10px" }}>
          {state.refs.map((r: { book: string; number: string; narrator: string; grading?: string }) => (
            <div key={r.book + r.number}>
              <p className="muted" style={{ margin: "2px 0" }}>الكتاب: {r.book} · الرقم: {r.number} · الصحابي: {r.narrator}</p>
              {r.grading && <p className="muted" style={{ margin: "2px 0" }}>الحكم: {r.grading}</p>}
            </div>
          ))}
          {state.primaryUrl && (
            <a href={state.primaryUrl} target="_blank" rel="noopener noreferrer">قراءة الحديث</a>
          )}
        </div>
      )}
      <div className="counter-row" style={{ flexDirection: "column", gap: 8 }}>
        {noCount ? (
          <button
            className="primary"
            onClick={bump}
            aria-pressed={count >= 1}
            aria-label={count >= 1 ? "تم الذكر، اضغط للإلغاء" : "عدّ، لم يُذكر بعد"}
            style={{ width: "100%", minHeight: 64, fontSize: "1.25rem", fontWeight: 700 }}
          >
            {count >= 1 ? "✓ تم الذكر" : "لم يُذكر بعد"}
            <span style={{ display: "block", fontSize: "0.9rem", fontWeight: 400, opacity: 0.85, marginTop: 4 }}>
              {count >= 1 ? "اضغط للإلغاء" : "اضغط للعدّ"}
            </span>
          </button>
        ) : (
        <button
          className="primary"
          onClick={bump}
          disabled={count >= state.count}
          style={{ width: "100%", minHeight: 64, fontSize: "1.25rem", fontWeight: 700, position: "relative", overflow: "hidden" }}
          aria-label={count >= state.count ? `تم الذكر، ${count} من ${state.count}` : `عدّ، أتممت ${count} من ${state.count}`}
        >
          <span aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: `${fillPercent(count, state.count)}%`, background: "rgba(255,255,255,0.22)", transition: "width .3s", pointerEvents: "none" }} />
          <span style={{ position: "relative" }}>
            {count >= state.count
              ? `✓ تم الذكر ${toArDigits(state.count)} مرة`
              : `أتممت ${toArDigits(count)} من ${toArDigits(state.count)}`}
            {count < state.count && (
              <span style={{ display: "block", fontSize: "0.9rem", fontWeight: 400, opacity: 0.85, marginTop: 4 }}>
                اضغط للعدّ
              </span>
            )}
          </span>
        </button>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="ghost" style={{ flex: 1, minHeight: 44 }} onClick={() => shareText(state.text, state.reference, "copy")}>
            نسخ
          </button>
          <button type="button" className="ghost" style={{ flex: 1, minHeight: 44 }} onClick={() => shareText(state.text, state.reference, "share")}>
            مشاركة
          </button>
        </div>
        <button
          className="link-btn reset-btn"
          onPointerDown={startLongPress}
          onPointerUp={cancelLongPress}
          onPointerLeave={cancelLongPress}
          onPointerCancel={cancelLongPress}
          onClick={() => setResetHint(true)}
          style={{ minHeight: 40 }}
        >
          {resetHint ? "اضغط مطولاً لثانية للتصفير" : "إعادة (اضغط مطولاً)"}
        </button>
      </div>
      <details className="source-note">
        <summary>المصدر والتفاصيل</summary>
      <p className="muted">{state.countNote}</p>
      {state.primaryNote && <p className="muted">{state.primaryNote}</p>}
      {itemId === "ap-1" && <p className="muted">لفظ الاستغفار مبيَّن في شرح الأوزاعي داخل الرواية.</p>}
      {itemId === "ap-3" && <p className="muted">ورد التهليل مع الدعاء التالي في صحيح مسلم، 593، دون عدد؛ فُصلا هنا للعدّ فقط.</p>}
      {!state.refs && (
      <p className="muted">
        المرجع: {state.reference}
        {state.primaryUrl && (
          <>
            {"، "}
            <a href={state.primaryUrl} target="_blank" rel="noopener noreferrer">
              قراءة الحديث
            </a>
          </>
        )}
      </p>
      )}
      </details>
    </div>
  );
}
