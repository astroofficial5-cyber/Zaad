"use client";

import { useEffect, useState } from "react";
import { TAFSIR_EDITIONS, getTafsirSurah, tafsirErrorMessage } from "../lib/tafsir.js";

// نافذة التفسير: سفلية على الموبايل، ومركزية على الشاشات الأكبر (انظر CSS .tafsir-sheet)
export default function TafsirSheet({
  open,
  suraNumber,
  suraName,
  ayaNumber,
  ayaText,
  edition,
  onEditionChange,
  onClose,
  onBookmark,
}: {
  open: boolean;
  suraNumber: number;
  suraName: string;
  ayaNumber: number;
  ayaText: string;
  edition: string;
  onEditionChange: (id: string) => void;
  onClose: () => void;
  onBookmark: () => void;
}) {
  const [state, setState] = useState<{ status: "loading" | "ok" | "error"; text?: string; message?: string }>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState({ status: "loading" });
    getTafsirSurah(edition, suraNumber)
      .then(({ map }) => {
        if (cancelled) return;
        const text = map[ayaNumber];
        setState(text ? { status: "ok", text } : { status: "error", message: "لا يوجد تفسير لهذه الآية في هذا الكتاب." });
      })
      .catch((err) => {
        if (!cancelled) setState({ status: "error", message: tafsirErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [open, edition, suraNumber, ayaNumber, attempt]);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(""), 2000);
    return () => window.clearTimeout(t);
  }, [note]);

  if (!open) return null;

  const ref = `سورة ${suraName} - آية ${ayaNumber}`;
  const plain = `${ayaText}\n\n${ref}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(plain);
      setNote("تم نسخ الآية");
    } catch {
      setNote("تعذر النسخ على هذا المتصفح");
    }
  }
  async function share() {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: ref, text: plain });
        return;
      }
      await copy();
    } catch {
      /* المستخدم ألغى المشاركة */
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="tafsir-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`تفسير ${ref}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-head">
          <strong>{ref}</strong>
          <button type="button" className="ghost sheet-close" onClick={onClose} aria-label="إغلاق">✕</button>
        </div>
        <p className="quran-text quran-verses sheet-aya">{ayaText}</p>

        <div className="sheet-tabs" role="group" aria-label="اختيار التفسير">
          {TAFSIR_EDITIONS.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`chip${edition === e.id ? " active" : ""}`}
              aria-pressed={edition === e.id}
              onClick={() => onEditionChange(e.id)}
            >
              {e.label}
            </button>
          ))}
        </div>

        <div className="sheet-body" aria-live="polite">
          {state.status === "loading" && <p className="muted">جاري تحميل التفسير…</p>}
          {state.status === "ok" && <p className="tafsir-text">{state.text}</p>}
          {state.status === "error" && (
            <>
              <p className="error">{state.message}</p>
              <button type="button" className="primary" onClick={() => setAttempt((n) => n + 1)}>إعادة المحاولة</button>
            </>
          )}
        </div>

        <div className="sheet-actions">
          <button type="button" className="ghost" onClick={onBookmark}>حفظ علامة هنا</button>
          <button type="button" className="ghost" onClick={copy}>نسخ</button>
          <button type="button" className="ghost" onClick={share}>مشاركة</button>
        </div>
        <p className="muted sheet-note" role="status">{note}</p>
      </div>
    </div>
  );
}
