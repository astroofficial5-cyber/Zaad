package com.zaad.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONObject

// بيجدول أوقات الصلاة في AlarmManager.setAlarmClock: الإنذار بيشتغل حتى والتطبيق مقفول، والـ Doze مش بيأجله.
object AdhanScheduler {
    const val MAX = 70
    const val EXTRA_KEY = "key"
    const val EXTRA_LABEL = "label"
    const val EXTRA_MUEZZIN = "muezzinId"
    const val EXTRA_PLAY = "play"

    // أندرويد 12+ بيحتاج إذن التنبيه الدقيق. من غير الإذن بنقع على نافذة غير دقيقة بدل ما الجدولة تفشل خالص.
    fun canScheduleExact(ctx: Context): Boolean {
        if (Build.VERSION.SDK_INT < 31) return true
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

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
        var exact = true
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
            try {
                am.setAlarmClock(AlarmManager.AlarmClockInfo(at, openAppIntent(ctx)), pi)
            } catch (e: SecurityException) {
                // الإذن مش متاح: نافذة 10 دقايق، الأذان بيشتغل متأخر شوية بدل ما يتلغي
                exact = false
                am.setWindow(AlarmManager.RTC_WAKEUP, at, 10 * 60 * 1000L, pi)
            }
            count++
        }
        return JSONObject().put("ok", true).put("count", count).put("exact", exact)
    }

    private const val TEST_CODE = 100

    // أذان تجريبي بعد delayMs، بكود منفصل عن الجدول الحقيقي
    fun scheduleTest(ctx: Context, payload: JSONObject): JSONObject {
        val muezzin = payload.optString("muezzinId", "").ifEmpty { null }
        val delay = payload.optLong("delayMs", 60000L)
        val intent = Intent(ctx, AdhanReceiver::class.java)
            .putExtra(EXTRA_KEY, "test")
            .putExtra(EXTRA_LABEL, ctx.getString(R.string.test_adhan_label))
            .putExtra(EXTRA_MUEZZIN, muezzin)
            .putExtra(EXTRA_PLAY, true)
        val pi = PendingIntent.getBroadcast(
            ctx, TEST_CODE, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val at = System.currentTimeMillis() + delay
        am.setAlarmClock(AlarmManager.AlarmClockInfo(at, openAppIntent(ctx)), pi)
        return JSONObject().put("ok", true).put("at", at)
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

    // بعد كل أذان أو ريستart أو تحديث للتطبيق: الجدولة بتتعاد من آخر payload اتحفظ.
    // بترجع عدد الإنذارات اللي اتجدولت، عشان نقدر ننبّه المستخدم يفتح التطبيق قبل ما الجدول يخلص.
    fun restoreSaved(ctx: Context): Int {
        val saved = AdhanStore(ctx).loadSchedule() ?: return 0
        return try {
            schedule(ctx, JSONObject(saved)).optInt("count", 0)
        } catch (e: Exception) {
            /* payload فاسد: مفيش حاجة نعملها، الصفحة هتعيد الجدولة لما تتفتح */
            0
        }
    }

    private fun openAppIntent(ctx: Context): PendingIntent = PendingIntent.getActivity(
        ctx, 9999, Intent(ctx, MainActivity::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
}
