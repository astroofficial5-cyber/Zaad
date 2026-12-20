// غلاف أندرويد: الملفات موجودة، وأسماء الجسر مطابقة لـ lib/nativeBridge.js، والـ workflow بيبني ويشغل النسخة.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const bridge = read("android/app/src/main/java/com/zaad/app/AdhanBridge.kt");
const nativeJs = read("lib/nativeBridge.js");
const manifest = read("android/app/src/main/AndroidManifest.xml");

test("ملفات المشروع الأساسية موجودة", () => {
  for (const f of [
    "android/settings.gradle.kts",
    "android/build.gradle.kts",
    "android/app/build.gradle.kts",
    "android/app/src/main/AndroidManifest.xml",
    "android/app/src/main/java/com/zaad/app/MainActivity.kt",
    "android/app/src/main/java/com/zaad/app/AdhanReceiver.kt",
    "android/app/src/main/java/com/zaad/app/AdhanService.kt",
    "android/app/src/main/java/com/zaad/app/BootReceiver.kt",
    "android/app/src/main/java/com/zaad/app/UpdateWorker.kt",
    "android/app/src/main/java/com/zaad/app/Notifications.kt",
    "android/README.md",
  ]) {
    assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `missing ${f}`);
  }
});

test("أسماء الجسر في Kotlin هي نفس اللي الويب بيناديها", () => {
  const methods = ["listAdhanFiles", "deleteAdhanFile", "pickAdhanFile", "canUseExactAlarms", "requestNotificationPermission", "scheduleAdhan", "cancelAdhan"];
  for (const m of methods) {
    assert.ok(bridge.includes(`fun ${m}(`), `bridge misses ${m}`);
    assert.ok(nativeJs.includes(m), `web misses ${m}`);
  }
  assert.ok(read("android/app/src/main/java/com/zaad/app/MainActivity.kt").includes('"AndroidAdhan"'));
});

test("المانيفست فيه الصلاحيات والخدمة المطلوبة للأذان", () => {
  for (const perm of ["INTERNET", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "FOREGROUND_SERVICE_MEDIA_PLAYBACK"]) {
    assert.ok(manifest.includes(`android.permission.${perm}`), `missing ${perm}`);
  }
  assert.ok(manifest.includes('android:foregroundServiceType="mediaPlayback"'));
  assert.ok(manifest.includes(".AdhanReceiver") && manifest.includes(".BootReceiver"));
});

test("التنبيه بيستخدم setAlarmClock (بيشتغل والتطبيق مقفول)", () => {
  assert.ok(read("android/app/src/main/java/com/zaad/app/AdhanScheduler.kt").includes("setAlarmClock("));
});

test("الـ workflow بيبني الموقع، وبيحطه في الغلاف، وبيبني APK موقّع وبيشغّله", () => {
  const wf = read(".github/workflows/android.yml");
  assert.ok(wf.includes("npm run build"));
  assert.ok(wf.includes("android/app/src/main/assets/web"));
  assert.ok(wf.includes("assembleRelease"));
  assert.ok(wf.includes("gh release create"));
});

test("رابط التحديث الأسبوعي هو رابط آخر نسخة من الـ release", () => {
  assert.ok(read("android/app/src/main/res/values/strings.xml").includes("releases/latest/download/zaad.apk"));
});

test("شاشة الأذان الكاملة: موجودة في المانيفست، وفوق شاشة القفل، والإشعار بيفتحها", () => {
  assert.ok(existsSync(new URL("../android/app/src/main/java/com/zaad/app/AdhanScreenActivity.kt", import.meta.url)));
  assert.ok(manifest.includes(".AdhanScreenActivity"));
  assert.ok(manifest.includes("android.permission.USE_FULL_SCREEN_INTENT"));
  const screen = read("android/app/src/main/java/com/zaad/app/AdhanScreenActivity.kt");
  assert.ok(screen.includes("FLAG_SHOW_WHEN_LOCKED") && screen.includes("FLAG_TURN_SCREEN_ON"));
  assert.ok(read("android/app/src/main/java/com/zaad/app/Notifications.kt").includes("setFullScreenIntent(screen, true)"));
});

test("الجدولة بتغطي 14 يوم (70 تنبيه) على الجانبين", () => {
  assert.ok(read("android/app/src/main/java/com/zaad/app/AdhanScheduler.kt").includes("const val MAX = 70"));
  assert.ok(nativeJs.includes("slice(0, 70)"));
  assert.ok(read("components/PrayerTab.tsx").includes("length: 14"));
});

test("مفيش خيار نغمة: الفاضي أو غير المعروف بيرجع للأذان المصري على الويب والأندرويد", () => {
  assert.ok(!read("components/MuezzinPanel.tsx").includes("نغمة تنبيه بسيطة"));
  assert.ok(read("lib/adhan.js").includes('playAdhanSound(builtinId("egypt"))'));
  assert.ok(read("android/app/src/main/java/com/zaad/app/AdhanService.kt").includes('store.builtinFile("egypt")'));
});

test("مجلد _next بيدخل الـ APK: القاعدة الافتراضية بتاعت المجلدات اللي بتبدأ بـ _ اتشالت، وCI بيتأكد", () => {
  const gradle = read("android/app/build.gradle.kts");
  assert.ok(gradle.includes("ignoreAssetsPattern"));
  assert.ok(!gradle.includes("<dir>_*"));
  assert.ok(read(".github/workflows/android.yml").includes("assets/web/_next/static"));
});

test("إذن التنبيه الدقيق واستثناء البطارية موجودين، والجدولة بتقع على نافذة لو الإذن مرفوض", () => {
  for (const perm of ["SCHEDULE_EXACT_ALARM", "USE_EXACT_ALARM", "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS", "WAKE_LOCK"]) {
    assert.ok(manifest.includes(`android.permission.${perm}`), `missing ${perm}`);
  }
  const sched = read("android/app/src/main/java/com/zaad/app/AdhanScheduler.kt");
  assert.ok(sched.includes("canScheduleExactAlarms()"));
  assert.ok(sched.includes("catch (e: SecurityException)") && sched.includes("setWindow("));
  assert.ok(sched.includes("fun canScheduleExact("));
});

test("الأذان بيتعاد جدولته بعد كل أذان وبعد الريستارت وتحديث التطبيق", () => {
  const receiver = read("android/app/src/main/java/com/zaad/app/AdhanReceiver.kt");
  assert.ok(receiver.includes("AdhanScheduler.restoreSaved(ctx)"));
  const boot = read("android/app/src/main/java/com/zaad/app/BootReceiver.kt");
  for (const action of ["ACTION_BOOT_COMPLETED", "ACTION_MY_PACKAGE_REPLACED", "ACTION_TIME_CHANGED", "ACTION_TIMEZONE_CHANGED"]) {
    assert.ok(boot.includes(action), `boot misses ${action}`);
  }
  assert.ok(manifest.includes("android.intent.action.BOOT_COMPLETED"));
  assert.ok(manifest.includes("android.intent.action.MY_PACKAGE_REPLACED"));
});

test("فحص التحديث: مقارنة النسخة بقائمة النسخ المنشورة، والجسر بيوصّل النتيجة للواجهة", () => {
  const checker = read("android/app/src/main/java/com/zaad/app/UpdateChecker.kt");
  assert.ok(checker.includes("api.github.com/repos/astroofficial5-cyber/Zaad/releases"));
  assert.ok(checker.includes("tag.startsWith(\"android-\")"));
  assert.ok(checker.includes("\"hasUpdate\""));
  const bridge = read("android/app/src/main/java/com/zaad/app/AdhanBridge.kt");
  for (const m of ["checkForUpdate", "openUrl", "exportSettings", "pickSettingsFile", "takeImportedSettings", "canUseExactAlarms", "isIgnoringBatteryOptimizations"]) {
    assert.ok(bridge.includes(`fun ${m}(`), `bridge misses ${m}`);
    assert.ok(nativeJs.includes(m), `web misses ${m}`);
  }
});

test("كل نسخة release لوحدها: مفيش حذف ولا استبدال، والرابط الثابت بيشاور على الأحدث", () => {
  const wf = read(".github/workflows/android.yml");
  assert.ok(wf.includes("gh release create"));
  assert.ok(wf.includes("--latest"));
  assert.ok(!wf.includes("release delete"));
  assert.ok(!wf.includes("--clobber"));
  assert.ok(wf.includes("gh release view"));
  assert.ok(read("android/app/src/main/res/values/strings.xml").includes("releases/latest/download/zaad.apk"));
});

test("الواجهة بتعرض قائمة النسخ القديمة وتصدير واستيراد الإعدادات", () => {
  const settings = read("components/SettingsTab.tsx");
  assert.ok(settings.includes("nativeUpdateInfo") && settings.includes("nativeOpenUrl"));
  assert.ok(settings.includes("exportSettings") && settings.includes("importSettings"));
  assert.ok(read("lib/nativeBridge.js").includes("settings-file-chosen"));
});

test("الإشعار اللي بيشغّل الأذان: الضغط عليه أو مسحه بيوقف الصوت", () => {
  const n = read("android/app/src/main/java/com/zaad/app/Notifications.kt");
  assert.ok(n.includes(".setContentIntent(stop)") && n.includes(".setDeleteIntent(stop)"));
  assert.ok(n.includes(".setOngoing(false)"));
});

test("الجدولة بتقرأ نتيجة الأسبوع بشكل {status,data} مش بشكل مسطح", () => {
  const pt = read("components/PrayerTab.tsx");
  assert.ok(pt.includes('r.status === "ok"') && pt.includes("r.data.timings"));
  assert.ok(!pt.includes("r.timings"));
});

test("زرار تجربة الأذان: جسر منفصل عن الجدول، وأذان بكود طلب مختلف", () => {
  assert.ok(read("lib/nativeBridge.js").includes("window.AndroidAdhan.testAdhan"));
  assert.ok(bridge.includes("fun testAdhan("));
  const sched = read("android/app/src/main/java/com/zaad/app/AdhanScheduler.kt");
  assert.ok(sched.includes("TEST_CODE = 100"));
  assert.ok(read("components/SettingsTab.tsx").includes("nativeTestAdhan"));
});

test("تشخيص الجدولة: الموبايل بيرجع عدد الأذانات المسجلة، والإعدادات بتعرضه", () => {
  assert.ok(bridge.includes("fun scheduleInfo("));
  assert.ok(read("lib/nativeBridge.js").includes("window.AndroidAdhan.scheduleInfo()"));
  assert.ok(read("components/SettingsTab.tsx").includes("nativeScheduleInfo"));
});
