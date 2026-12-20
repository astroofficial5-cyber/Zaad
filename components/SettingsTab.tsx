"use client";

import { useEffect, useState } from "react";
import { METHODS } from "../lib/prayerApi.js";
import { PRAYER_KEYS, PRAYER_NAMES } from "../lib/time.js";
import MuezzinPanel from "./MuezzinPanel";
import { requestNotificationPermission } from "../lib/adhan.js";
import { DEFAULT_SETTINGS } from "../lib/settings.js";
import {
  isNative,
  nativeTestAdhan,
  nativeScheduleInfo,
  nativeCanUseExact,
  nativeRequestNotifications,
  nativeRequestExactAlarm,
  nativeBatteryExempt,
  nativeRequestBatteryExempt,
  nativeUpdateInfo,
  nativeOpenUrl,
  nativeExportSettings,
  nativeImportSettings,
} from "../lib/nativeBridge.js";
import { collectBackup, backupToText, applyBackup } from "../lib/settingsBackup.js";

const RELEASES_PAGE = "https://github.com/astroofficial5-cyber/Zaad/releases";

type Props = { settings: any; onChange: (s: any) => void };

export default function SettingsTab({ settings, onChange }: Props) {
  const [notifNote, setNotifNote] = useState("");
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [nativeSched, setNativeSched] = useState<{ count: number; nextAt?: number; nextLabel?: string; play?: boolean } | null>(null);
  useEffect(() => {
    setNativeSched(nativeScheduleInfo());
  }, []);
  const [native, setNative] = useState(false);
  const [exactOk, setExactOk] = useState(true);
  const [batteryOk, setBatteryOk] = useState(true);
  const [appVersion, setAppVersion] = useState("");
  const [schedInfo, setSchedInfo] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [updateNote, setUpdateNote] = useState("");
  const [showVersions, setShowVersions] = useState(false);
  const [backupNote, setBackupNote] = useState("");

  useEffect(() => {
    const on = isNative();
    setNative(on);
    if (!on) return;
    setExactOk(nativeCanUseExact());
    setBatteryOk(nativeBatteryExempt());
    const cached = nativeUpdateInfo(false);
    if (cached) {
      setInfo(cached);
      setAppVersion(cached.currentName || "");
    }
    const refresh = () => {
      setExactOk(nativeCanUseExact());
      setBatteryOk(nativeBatteryExempt());
    };
    window.addEventListener("native-resume", refresh);
    return () => window.removeEventListener("native-resume", refresh);
  }, []);

  const set = (patch: any) => onChange({ ...settings, ...patch });

  const setOffset = (key: string, value: string) => {
    const n = Math.max(-60, Math.min(60, Number(value) || 0));
    set({ offsets: { ...settings.offsets, [key]: n } });
  };

  async function toggleNotifications(on: boolean) {
    if (on && isNative()) {
      nativeRequestNotifications();
      setNotifNote(
        nativeCanUseExact()
          ? ""
          : "أندرويد مش مفعّل فيه التنبيه الدقيق للتطبيق. من غير الإذن ده الأذان ممكن يتأخر دقايق، وتقدر تفعّله من تحت."
      );
    } else if (on) {
      const perm = await requestNotificationPermission();
      setNotifNote(
        perm === "granted"
          ? ""
          : perm === "unsupported"
          ? "المتصفح ده مش بيدعم الإشعارات"
          : "الإشعارات متقفلة من إعدادات المتصفح. التنبيه بالصوت هيشتغل بس لو الصفحة مفتوحة"
      );
    }
    set({ notifications: on });
  }

  function checkUpdate() {
    setChecking(true);
    setUpdateNote("");
    const next = nativeUpdateInfo(true);
    setChecking(false);
    if (!next || next.error) {
      setUpdateNote("تعذّر الوصول لصفحة النسخ. جرّب تاني لما يكون في نت.");
      return;
    }
    setInfo(next);
    setAppVersion(next.currentName || appVersion);
    setUpdateNote(next.hasUpdate ? "فيه نسخة أحدث متاحة." : "انت على آخر نسخة.");
  }

  function exportSettings() {
    const text = backupToText(collectBackup());
    nativeExportSettings(text);
    setBackupNote("اختار مكان حفظ الملف. الملف فيه إعداداتك بس، ومقروء بنص عادي.");
  }

  async function importSettings() {
    const text = await nativeImportSettings();
    if (!text) return;
    const res = applyBackup(text);
    if (!res.ok) {
      setBackupNote("الملف ده مش نسخة إعدادات صالحة لزاد.");
      return;
    }
    setBackupNote(`تم استيراد ${res.applied} إعداد. التطبيق هيعيد التحميل دلوقتي.`);
    setTimeout(() => {
      try {
        window.location.reload();
      } catch {
        /* لو الريفريش مش متاح، الإعدادات هتظهر في الفتحة الجاية */
      }
    }, 900);
  }

  const releases: any[] = info?.releases || [];

  return (
    <section aria-label="الإعدادات">
      <div className="card">
        <h2>طريقة الحساب</h2>
        <select value={settings.method} onChange={(e) => set({ method: Number(e.target.value) })} className="full">
          {METHODS.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>

        <h2 style={{ marginTop: 16 }}>حساب العصر</h2>
        <label className="row">
          <span>شافعي / مالكي / حنبلي</span>
          <input type="radio" name="school" checked={settings.school === 0} onChange={() => set({ school: 0 })} />
        </label>
        <label className="row">
          <span>حنفي</span>
          <input type="radio" name="school" checked={settings.school === 1} onChange={() => set({ school: 1 })} />
        </label>
      </div>

      <div className="card">
        <h2>تعديل الدقائق لكل صلاة</h2>
        <p className="muted">من -60 لـ 60 دقيقة. مفيد لو المسجد عندك بيختلف.</p>
        {PRAYER_KEYS.map((key) => (
          <div className="row" key={key}>
            <span>{(PRAYER_NAMES as any)[key]}</span>
            <input
              type="number"
              min={-60}
              max={60}
              value={settings.offsets[key] ?? 0}
              onChange={(e) => setOffset(key, e.target.value)}
              style={{ width: 90 }}
            />
          </div>
        ))}
      </div>

      <div className="card">
        <h2>التنبيهات</h2>
        <label className="row">
          <span>تنبيه عند كل صلاة</span>
          <input type="checkbox" checked={settings.notifications} onChange={(e) => toggleNotifications(e.target.checked)} />
        </label>
        <label className="row">
          <span>تشغيل الصوت</span>
          <input type="checkbox" checked={settings.playAdhan} onChange={(e) => set({ playAdhan: e.target.checked })} />
        </label>
        {notifNote && <p className="warn">{notifNote}</p>}
        <p className="muted">
          {native
            ? "الأذان بيتشغل من نظام أندرويد في وقته حتى والتطبيق مقفول، والجدول بيتجدد لوحده."
            : "على الويب: التنبيه يشتغل والصفحة مفتوحة فقط، ومش مضمون في الخلفية أو مع قفل الشاشة أو إغلاق المتصفح. حمّل تطبيق أندرويد عشان الأذان يشتغل والتطبيق مقفول."}
        </p>
      </div>

      <MuezzinPanel muezzinId={settings.muezzinId} onSelect={(id) => set({ muezzinId: id })} />
      {isNative() && (
        <button
          className="ghost full"
          onClick={() => {
            const r = nativeTestAdhan({ muezzinId: settings.muezzinId });
            setTestMsg(r && r.ok ? "هيتشغّل الأذان بعد دقيقة. اقفل الشاشة وانتظر." : "تعذر جدولة التجربة.");
          }}
        >
          تجربة الأذان بعد دقيقة
        </button>
      )}
      {testMsg && <p className="muted">{testMsg}</p>}
      {nativeSched && (
        <p className="muted">
          الأذانات المجدولة: {nativeSched.count}
          {nativeSched.count > 0 && nativeSched.nextAt
            ? ` — الجاية: ${nativeSched.nextLabel} ${new Date(nativeSched.nextAt).toLocaleString("ar-EG")}`
            : ""}
          {nativeSched.count > 0 ? ` — الصوت: ${nativeSched.play ? "مفعّل" : "مقفول"}` : ""}
        </p>
      )}

      {native && (
        <div className="card">
          <h2>التطبيق</h2>
          <p className="muted">النسخة المثبتة: {appVersion || "—"}</p>
          <button className="ghost" onClick={checkUpdate} disabled={checking}>
            {checking ? "بيتحقق…" : "التحقق من وجود تحديث"}
          </button>
          {updateNote && <p className={info?.hasUpdate ? "warn" : "muted"}>{updateNote}</p>}
          {info?.hasUpdate && (
            <button style={{ marginTop: 8 }} onClick={() => nativeOpenUrl(info.url)}>
              تنزيل النسخة الجديدة
            </button>
          )}

          {!exactOk && (
            <>
              <h2 style={{ marginTop: 16 }}>التنبيه الدقيق</h2>
              <p className="warn">إذن التنبيه الدقيق مقفول. من غيره الأذان ممكن يتأخر دقايق.</p>
              <button className="ghost" onClick={() => nativeRequestExactAlarm()}>تفعيل التنبيه الدقيق</button>
            </>
          )}

          {!batteryOk && (
            <>
              <h2 style={{ marginTop: 16 }}>تحسين البطارية</h2>
              <p className="warn">النظام ممكن يوقف جدولة الأذان لما التطبيق مقفول. اسمح لزاد بالعمل في الخلفية.</p>
              <button className="ghost" onClick={() => nativeRequestBatteryExempt()}>السماح بالعمل في الخلفية</button>
            </>
          )}

          <h2 style={{ marginTop: 16 }}>كل النسخ</h2>
          <p className="muted">
            النسخ القديمة بتفضل موجودة على جيت هب، وتقدر ترجع لأي واحدة. الرجوع لنسخة أقدم بيحتاج تحذف
            التطبيق الأول (أندرويد مش بيقبل تنزيل نسخة أقدم فوق الأحدث)، والحذف بيمسح إعداداتك، فصدّرها في ملف قبلها.
          </p>
          <button className="ghost" onClick={() => setShowVersions((v) => !v)}>
            {showVersions ? "إخفاء قائمة النسخ" : "اعرض النسخ السابقة"}
          </button>
          {showVersions && (
            <div style={{ marginTop: 8 }}>
              {releases.length === 0 && <p className="muted">مفيش قائمة محفوظة. اضغط «التحقق من وجود تحديث».</p>}
              {releases.map((r) => (
                <div className="row" key={r.tag}>
                  <span>
                    {(r.tag || "").replace("android-", "نسخة ")} · {r.date}
                  </span>
                  <button className="ghost" onClick={() => nativeOpenUrl(r.url)}>تنزيل</button>
                </div>
              ))}
            </div>
          )}
          <button className="ghost" style={{ marginTop: 8 }} onClick={() => nativeOpenUrl(RELEASES_PAGE)}>
            افتح قائمة النسخ في المتصفح
          </button>

          <h2 style={{ marginTop: 16 }}>نسخة احتياطية من الإعدادات</h2>
          <p className="muted">
            صدّر إعداداتك في ملف قبل أي تحديث أو رجوع لنسخة قديمة، وبعد التثبيت استوردها. الملف فيه المؤذن
            والمكان وطريقة الحساب والتعديلات والمظهر وحجم خط القرآن. ملفات الأذان اللي ضفتها من جهازك مش بتتنقل في الملف.
          </p>
          <div className="row">
            <button className="ghost" onClick={exportSettings}>تصدير الإعدادات</button>
            <button className="ghost" onClick={importSettings}>استيراد الإعدادات</button>
          </div>
          {backupNote && <p className="muted">{backupNote}</p>}
        </div>
      )}

      <div className="card">
        <h2>المظهر</h2>
        <select value={settings.theme} onChange={(e) => set({ theme: e.target.value })} className="full">
          <option value="auto">تلقائي حسب الجهاز</option>
          <option value="light">فاتح</option>
          <option value="dark">ليلي</option>
        </select>
        <button className="ghost" style={{ marginTop: 12 }} onClick={() => onChange(structuredClone(DEFAULT_SETTINGS))}>
          استعادة الإعدادات الافتراضية
        </button>
      </div>
    </section>
  );
}
