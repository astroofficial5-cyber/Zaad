"use client";

import { useEffect, useMemo, useState } from "react";
import { qiblaDirection } from "../lib/qibla.js";

export default function QiblaTab({
  place,
  onGoToPrayer,
  hidden,
}: {
  place: any;
  onGoToPrayer: () => void;
  hidden: boolean;
}) {
  // حالة مستشعر الاتجاه (البوصلة): الشاشة بتعرض رسالة إرشادية حسب الحالة
  const [sensor, setSensor] = useState<"checking" | "unsupported" | "no-reading" | "ok">("checking");
  // اتجاه الجهاز (من الشمال) والبوصلة الحية: السهم بيلف مع الجهاز بعد ما المستخدم يفعّلها
  const [heading, setHeading] = useState<number | null>(null);
  const [compassOn, setCompassOn] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setSensor("unsupported");
      return;
    }
    let got = false;
    const onOrientation = (e: Event) => {
      const ev = e as DeviceOrientationEvent;
      if (ev.alpha !== null && ev.alpha !== undefined) {
        got = true;
        setSensor("ok");
        // alpha بيتعد عكس عقارب الساعة، فالاتجاه من الشمال = 360 - alpha
        const h = (360 - ev.alpha) % 360;
        setHeading((prev) => (prev === null || Math.abs(prev - h) >= 1 ? h : prev));
      }
    };
    window.addEventListener("deviceorientationabsolute", onOrientation);
    window.addEventListener("deviceorientation", onOrientation);
    // لو مفيش قراءة بعد ثانيتين ونص، بنعرض رسالة المعايرة بدل ما نسيب الشاشة فاضية
    const timer = window.setTimeout(() => {
      if (!got) setSensor("no-reading");
    }, 2500);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onOrientation);
      window.removeEventListener("deviceorientation", onOrientation);
      window.clearTimeout(timer);
    };
  }, []);

  // تفعيل البوصلة لازم يكون بضغطة من المستخدم (iOS بيطلب إذن الحركة والاتجاه)
  async function enableCompass() {
    try {
      const DOE = (window as any).DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === "function") {
        const res = await DOE.requestPermission();
        if (res !== "granted") {
          setCompassOn(false);
          return;
        }
      }
      setCompassOn(true);
    } catch {
      setCompassOn(false);
    }
  }

  const lat = place?.lat;
  const lon = place?.lon;

  // الحساب محلي بالكامل (زاوية دائرة العظمى للكعبة)، فمفيش شبكة ولا خطأ شبكة هنا
  const direction = useMemo(
    () => (lat === undefined || lon === undefined ? null : qiblaDirection(lat, lon)),
    [lat, lon]
  );

  return (
    <section hidden={hidden} aria-label="القبلة">
      {!place && (
        <div className="card warn-box">
          <p style={{ margin: 0 }}>يجب اختيار المكان أولًا لحساب اتجاه القبلة من إحداثياته.</p>
          <button className="primary" style={{ marginTop: 10 }} onClick={onGoToPrayer}>
            اختيار المكان
          </button>
        </div>
      )}

      {place && direction === null && (
        <div className="card warn-box">
          <p style={{ margin: 0 }}>إحداثيات المكان غير صالحة. اختر المكان مرة أخرى.</p>
          <button className="primary" style={{ marginTop: 10 }} onClick={onGoToPrayer}>
            تغيير المدينة
          </button>
        </div>
      )}

      {place && direction !== null && (
        <div className="card" style={{ textAlign: "center" }}>
          <p className="muted" style={{ margin: "0 0 8px" }}>القبلة من {place.name}</p>
          <div
            role="img"
            aria-label={`السهم يشير إلى ${direction.toFixed(1)} درجة من الشمال`}
            style={{
              fontSize: 72, color: "var(--accent)",
              transform: `rotate(${compassOn && heading !== null ? direction - heading : direction}deg)`,
              transition: "transform .3s",
              lineHeight: 1,
            }}
          >
            ↑
          </div>
          <p>الاتجاه: {direction.toFixed(1)}° من الشمال الحقيقي</p>
          <button className="ghost" style={{ minHeight: 44 }} onClick={onGoToPrayer}>
            تغيير المدينة
          </button>
          <p className="warn">
            السهم بيوضح اتجاه القبلة بالنسبة للشمال فقط. الشاشة مش بتقرأ البوصلة، فلازم تحدد الشمال بنفسك أو بتطبيق بوصلة.
          </p>
          {sensor !== "unsupported" && (
            <p style={{ margin: "8px 0" }}>
              {compassOn && heading !== null ? (
                <span className="muted">البوصلة شغالة: السهم بيلف مع الجهاز.</span>
              ) : (
                <button className="primary" onClick={enableCompass}>
                  تفعيل البوصلة (السهم يلف مع الجهاز)
                </button>
              )}
            </p>
          )}
          {sensor === "unsupported" && (
            <p className="muted">
              متصفحك ما بيدعمش مستشعر الاتجاه. استخدم بوصلة الجهاز أو تطبيق بوصلة لتحديد الشمال.
            </p>
          )}
          {sensor === "no-reading" && (
            <p className="muted">
              لا توجد قراءة من مستشعر الاتجاه على جهازك الآن. تأكد من تفعيل إذن الحركة والاتجاه، وحرّك الهاتف على شكل رقم 8 لمعايرة البوصلة.
            </p>
          )}
          {sensor === "ok" && (
            <p className="muted">
              لو الاتجاه مش دقيق، حرّك الهاتف في شكل رقم 8 لمعايرة البوصلة، وابعد عن المعادن والمغناطيس.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
