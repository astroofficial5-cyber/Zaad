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
