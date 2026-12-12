package com.zaad.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import org.json.JSONObject

// بيجدول أوقات الصلاة في AlarmManager.setAlarmClock: الإنذار بيشتغل حتى والتطبيق مقفول، والـ Doze مش بيأجله.
object AdhanScheduler {
    const val MAX = 70
    const val EXTRA_KEY = "key"
    const val EXTRA_LABEL = "label"
    const val EXTRA_MUEZZIN = "muezzinId"
    const val EXTRA_PLAY = "play"

    // payload: { playAudio, muezzinId, items: [{ key, label, at }] } و at بالملي ثانية
    fun schedule(ctx: Context, payload: JSONObject): JSONObject {
        cancel(ctx)
        AdhanStore(ctx).saveSchedule(payload.toString())

        val items = payload.optJSONArray("items") ?: return JSONObject().put("ok", false)
        val play = payload.optBoolean("playAudio", false)
        val muezzin = payload.optString("muezzinId", "").ifEmpty { null }
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val now = System.currentTimeMillis()

        var count = 0
        val n = minOf(items.length(), MAX)
        for (i in 0 until n) {
            val item = items.getJSONObject(i)
            val at = item.getLong("at")
            if (at <= now) continue
            val intent = Intent(ctx, AdhanReceiver::class.java)
                .putExtra(EXTRA_KEY, item.optString("key"))
                .putExtra(EXTRA_LABEL, item.optString("label"))
                .putExtra(EXTRA_MUEZZIN, muezzin)
                .putExtra(EXTRA_PLAY, play)
            val pi = PendingIntent.getBroadcast(
                ctx, i, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            am.setAlarmClock(AlarmManager.AlarmClockInfo(at, openAppIntent(ctx)), pi)
            count++
        }
        return JSONObject().put("ok", true).put("count", count)
    }

    fun cancel(ctx: Context) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        for (i in 0 until MAX) {
            val existing = PendingIntent.getBroadcast(
                ctx, i, Intent(ctx, AdhanReceiver::class.java),
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (existing != null) {
                am.cancel(existing)
                existing.cancel()
            }
        }
        AdhanStore(ctx).saveSchedule(null)
    }

    // بعد الريستart: الجدولة بتتعاد من آخر payload اتحفظ
    fun restoreSaved(ctx: Context) {
        val saved = AdhanStore(ctx).loadSchedule() ?: return
        try {
            schedule(ctx, JSONObject(saved))
        } catch (e: Exception) {
            /* payload فاسد: مفيش حاجة نعملها، الصفحة هتعيد الجدولة لما تتفتح */
        }
    }

    private fun openAppIntent(ctx: Context): PendingIntent = PendingIntent.getActivity(
        ctx, 9999, Intent(ctx, MainActivity::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
}
