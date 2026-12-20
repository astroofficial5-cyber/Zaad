package com.zaad.app

import android.webkit.JavascriptInterface
import org.json.JSONObject

// الأسماء دي لازم تطابق lib/nativeBridge.js (اختبارها في tests/androidApp.test.mjs).
// JavascriptInterface بيتنادى من خيط خلفي، فأي عمل على الواجهة بيتحول للخيط الرئيسي جوه MainActivity.
// النداءات اللي بتحتاج نت (checkForUpdate) بتشتغل على نفس الخيط الخلفي، مش على خيط الواجهة.
class AdhanBridge(private val activity: MainActivity, private val store: AdhanStore) {

    @JavascriptInterface
    fun listAdhanFiles(): String = store.listFiles().toString()

    @JavascriptInterface
    fun deleteAdhanFile(id: String) = store.deleteFile(id)

    @JavascriptInterface
    fun pickAdhanFile() = activity.openPicker()

    @JavascriptInterface
    fun canUseExactAlarms(): Boolean = AdhanScheduler.canScheduleExact(activity)

    @JavascriptInterface
    fun requestExactAlarmPermission() = activity.openExactAlarmSettings()

    @JavascriptInterface
    fun isIgnoringBatteryOptimizations(): Boolean = activity.isIgnoringBatteryOptimizations()

    @JavascriptInterface
    fun requestIgnoreBatteryOptimizations() = activity.requestIgnoreBatteryOptimizations()

    @JavascriptInterface
    fun requestNotificationPermission() = activity.requestNotifications()

    @JavascriptInterface
    fun scheduleAdhan(payload: String): String = try {
        AdhanScheduler.schedule(activity, JSONObject(payload)).toString()
    } catch (e: Exception) {
        "{\"ok\":false}"
    }

    @JavascriptInterface
    fun cancelAdhan() = AdhanScheduler.cancel(activity)

    // تشخيص: كام أذان متسجل فعلاً، وأقرب واحد
    @JavascriptInterface
    fun scheduleInfo(): String {
        val saved = store.loadSchedule() ?: return "{\"count\":0}"
        return try {
            val p = JSONObject(saved)
            val items = p.optJSONArray("items") ?: return "{\"count\":0}"
            val now = System.currentTimeMillis()
            var count = 0
            var nextAt = 0L
            var nextLabel = ""
            for (i in 0 until items.length()) {
                val it = items.getJSONObject(i)
                val at = it.getLong("at")
                if (at <= now) continue
                count++
                if (nextAt == 0L || at < nextAt) {
                    nextAt = at
                    nextLabel = it.optString("label")
                }
            }
            JSONObject()
                .put("count", count)
                .put("nextAt", nextAt)
                .put("nextLabel", nextLabel)
                .put("play", p.optBoolean("playAudio", false))
                .put("muezzinId", p.optString("muezzinId", ""))
                .toString()
        } catch (e: Exception) {
            "{\"count\":0}"
        }
    }

    @JavascriptInterface
    fun testAdhan(payload: String): String = try {
        AdhanScheduler.scheduleTest(activity, JSONObject(payload)).toString()
    } catch (e: Exception) {
        "{\"ok\":false}"
    }

    // معلومات النسخة المثبتة + آخر نسخة منشورة + كل النسخ القديمة
    @JavascriptInterface
    fun checkForUpdate(force: Boolean): String = UpdateChecker.check(activity, force).toString()

    @JavascriptInterface
    fun openUrl(url: String) = activity.openExternal(url)

    // نسخة احتياطية من الإعدادات: تصدير لملف يختاره المستخدم، واستيراد ملف كان صدّره قبل كده
    @JavascriptInterface
    fun exportSettings(json: String) = activity.exportSettings(json)

    @JavascriptInterface
    fun pickSettingsFile() = activity.pickSettingsFile()

    @JavascriptInterface
    fun takeImportedSettings(): String = activity.takeImportedSettings()
}
