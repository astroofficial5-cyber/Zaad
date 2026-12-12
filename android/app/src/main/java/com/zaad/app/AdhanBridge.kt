package com.zaad.app

import android.webkit.JavascriptInterface
import org.json.JSONObject

// الأسماء دي لازم تطابق lib/nativeBridge.js (اختبارها في tests/androidApp.test.mjs).
// JavascriptInterface بيتنادى من خيط خلفي، فأي عمل على الواجهة بيتحول للخيط الرئيسي جوه MainActivity.
class AdhanBridge(private val activity: MainActivity, private val store: AdhanStore) {

    @JavascriptInterface
    fun listAdhanFiles(): String = store.listFiles().toString()

    @JavascriptInterface
    fun deleteAdhanFile(id: String) = store.deleteFile(id)

    @JavascriptInterface
    fun pickAdhanFile() = activity.openPicker()

    // setAlarmClock مش محتاج صلاحية الـ exact alarm، فالجدولة دايماً متاحة
    @JavascriptInterface
    fun canUseExactAlarms(): Boolean = true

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
}
