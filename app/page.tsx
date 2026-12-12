"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import PrayerTab from "../components/PrayerTab";
import AzkarTab from "../components/AzkarTab";
import QuranTextTab from "../components/QuranTextTab";
import QiblaTab from "../components/QiblaTab";
import SettingsTab from "../components/SettingsTab";
import { loadSettings, saveSettings, loadPlace, DEFAULT_SETTINGS } from "../lib/settings.js";
import { applyFirstRun } from "../lib/firstRun.js";
import { TAB_KEY, isValidTab, scrollKey, parseScroll } from "../lib/uiState.js";

const TABS = [
  { id: "prayer", label: "الصلاة" },
  { id: "azkar", label: "الأذكار" },
  { id: "quran", label: "القرآن" },
  { id: "qibla", label: "القبلة" },
  { id: "settings", label: "الإعدادات" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// تخزين الحالة بعد الريفريش: لو التخزين مش متاح، الموقع بيفتح من الأول عادي
function readKey(key: string): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeKey(key: string, value: string) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, value);
  } catch {
    /* التخزين مش متاح */
  }
}

const ICONS: Record<TabId, ReactElement> = {
  prayer: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  ),
  azkar: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  ),
  quran: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5V4.5" />
    </svg>
  ),
  qibla: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14 3h-4l-.6 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2 1.2L10 21h4l.6-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" />
    </svg>
  ),
};

export default function Home() {
  const [tab, setTab] = useState<TabId>("prayer");
  const tabRef = useRef<TabId>("prayer");
  tabRef.current = tab;
  // موضع التمرير اللي لسه متستعادش بعد الريفريش (null يعني مفيش استعادة معلقة)
  const pendingScrollRestore = useRef<number | null>(null);

  // بنحفظ موضع التمرير للتبويب الحالي، إلا لو الاستعادة لسه شغالة (عشان ما نمسحش الموضع المحفوظ بصفر)
  function saveScroll(id: TabId) {
    if (pendingScrollRestore.current !== null || typeof window === "undefined") return;
    writeKey(scrollKey(id), String(Math.round(window.scrollY)));
  }

  // تغيير التبويب بيتسجل كخطوة في التاريخ، فزر الرجوع يرجع للتبويب السابق بدل ما يطلع من الموقع
  function goTab(id: TabId) {
    if (id === tab) return;
    saveScroll(tab);
    writeKey(TAB_KEY, id);
    try {
      window.history.pushState({ zaadTab: id }, "");
    } catch {
      /* التاريخ مش متاح: التبديل بيشتغل عادي */
    }
    setTab(id);
  }
  const [settings, setSettings] = useState<any>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  // المكان متخزن هنا عشان كل التبويبات (الصلاة والقبلة) تشوف نفس التغيير فوراً
  const [place, setPlace] = useState<any>(null);

  // استعادة التبويب بعد الريفريش، وزر الرجوع في الموبايل: يرجع خطوة داخل الموقع
  useEffect(() => {
    const saved = readKey(TAB_KEY);
    const initial: TabId = isValidTab(saved) ? (saved as TabId) : "prayer";
    if (initial !== "prayer") setTab(initial);
    try {
      window.history.replaceState({ zaadTab: initial }, "");
    } catch {
      /* مفيش تاريخ */
    }
    const onPop = (e: PopStateEvent) => {
      const st = e.state as { zaadTab?: TabId } | null;
      if (st && st.zaadTab) {
        setTab(st.zaadTab);
        writeKey(TAB_KEY, st.zaadTab);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // استعادة موضع التمرير: الصفحة بتتحمل على مراحل (القرآن والمواقيت)، فبنحاول لحد ما الصفحة تكون طويلة كفاية
  useEffect(() => {
    const y = parseScroll(readKey(scrollKey(isValidTab(readKey(TAB_KEY)) ? (readKey(TAB_KEY) as TabId) : "prayer")));
    pendingScrollRestore.current = y > 0 ? y : null;
    let timer: number | null = null;
    let tries = 0;
    const cancel = () => {
      pendingScrollRestore.current = null;
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    };
    const step = () => {
      timer = null;
      if (pendingScrollRestore.current === null) return;
      tries++;
      const target = pendingScrollRestore.current;
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      if (maxY >= target || tries > 60) {
        window.scrollTo(0, Math.max(0, Math.min(target, maxY)));
        pendingScrollRestore.current = null;
        return;
      }
      timer = window.setTimeout(step, 100);
    };
    // لو المستخدم بدأ يتحرك بنفسه، بنوقف الاستعادة عشان ما نشدّهوش
    window.addEventListener("wheel", cancel, { passive: true, once: true });
    window.addEventListener("touchstart", cancel, { passive: true, once: true });
    if (pendingScrollRestore.current !== null) step();

    // حفظ الموضع أثناء التمرير، وعند إخفاء الصفحة (قبل الريفريش أو الخروج)
    let saveTimer: number | null = null;
    const onScroll = () => {
      if (saveTimer !== null) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        saveTimer = null;
        saveScroll(tabRef.current);
      }, 250);
    };
    const onHide = () => saveScroll(tabRef.current);
    const onVis = () => {
      if (document.visibilityState === "hidden") onHide();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancel();
      if (saveTimer !== null) window.clearTimeout(saveTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    const loaded = loadSettings();
    const initial = applyFirstRun(loaded);
    if (initial !== loaded) saveSettings(initial);
    setSettings(initial);
    setPlace(loadPlace());
    setReady(true);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // الـ PWA اختياري، والتطبيق يشتغل بدونه
      });
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);

  const update = (next: any) => {
    setSettings(next);
    saveSettings(next);
  };

  return (
    <div className="app">
      <header className="brand">
        <img className="brand-logo" src="./logo-transparent.png" alt="شعار زاد" width={40} height={40} />
        <div>
          <h1>زاد</h1>
        </div>
      </header>

      <nav className="nav" role="tablist" aria-label="أقسام التطبيق">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? "tab active" : "tab"}
            onClick={() => goTab(t.id)}
          >
            <span className="tab-icon" aria-hidden="true">{ICONS[t.id]}</span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>

      {ready && (
        <>
          <PrayerTab
            settings={settings}
            place={place}
            onPlaceChange={setPlace}
            hidden={tab !== "prayer"}
            onNavigate={(id) => goTab(id as TabId)}
          />
          <AzkarTab hidden={tab !== "azkar"} />
          <QuranTextTab hidden={tab !== "quran"} />
          <QiblaTab place={place} onGoToPrayer={() => goTab("prayer")} hidden={tab !== "qibla"} />
          {tab === "settings" && <SettingsTab settings={settings} onChange={update} />}
        </>
      )}
      <footer className="app-footer">
        <p>
          نص القرآن من <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer">tanzil.net</a>.
        </p>
        <p>المواقيت من Aladhan API، وطريقة الحساب تظهر في الإعدادات.</p>
        <p>
          تسجيل أذان مكة: Seyfula Islam، مرخّص CC BY 3.0 (<a href="https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>)، بعد قص وضغط الصوت.
        </p>
        <p>
          تسجيل أذان المدينة: ejaz215، مرخّص CC BY 3.0 (<a href="https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>)، بعد تحويل الصوت.
        </p>
        <p>الإعدادات والملفات المحفوظة تُخزَّن على جهازك فقط، ولا تُرسل لأي خادم.</p>
      </footer>
    </div>
  );
}
