package com.zaad.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

object Notifications {
    const val CH_PRAYER = "prayer"
    const val CH_ADHAN = "adhan_playing"
    const val CH_UPDATE = "update"

    fun ensureChannels(ctx: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        // قناة مواقيت الصلاة بدون صوت، لأن الأذان نفسه بيتشغل من الخدمة
        val prayer = NotificationChannel(CH_PRAYER, ctx.getString(R.string.ch_prayer), NotificationManager.IMPORTANCE_HIGH)
        prayer.setSound(null, null)
        nm.createNotificationChannel(prayer)
        nm.createNotificationChannel(NotificationChannel(CH_ADHAN, ctx.getString(R.string.ch_adhan), NotificationManager.IMPORTANCE_LOW))
        nm.createNotificationChannel(NotificationChannel(CH_UPDATE, ctx.getString(R.string.ch_update), NotificationManager.IMPORTANCE_DEFAULT))
    }

    private fun canNotify(ctx: Context): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return false
        return NotificationManagerCompat.from(ctx).areNotificationsEnabled()
    }

    fun showPrayer(ctx: Context, label: String) {
        ensureChannels(ctx)
        if (!canNotify(ctx)) return
        val n = NotificationCompat.Builder(ctx, CH_PRAYER)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(label)
            .setContentText(ctx.getString(R.string.prayer_now))
            .setAutoCancel(true)
            .setContentIntent(openApp(ctx))
            .build()
        try {
            NotificationManagerCompat.from(ctx).notify(label.hashCode(), n)
        } catch (e: SecurityException) {
            /* الصلاحية اتسحبت وقت التشغيل */
        }
    }

    // إشعار الأذان وهو بيشتغل: مستمر، وفيه زر إيقاف
    fun playingNotification(ctx: Context, label: String): Notification {
        val stop = PendingIntent.getService(
            ctx, 1,
            Intent(ctx, AdhanService::class.java).setAction(AdhanService.ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        // شاشة الأذان الكاملة: بتظهر فوق شاشة القفل
        val screen = PendingIntent.getActivity(
            ctx, 3,
            Intent(ctx, AdhanScreenActivity::class.java)
                .putExtra(AdhanScheduler.EXTRA_LABEL, label)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return NotificationCompat.Builder(ctx, CH_ADHAN)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(label)
            .setContentText(ctx.getString(R.string.prayer_now))
            // الإشعار بيتقفل لوحده، والضغط عليه أو مسحه بيوقف الأذان
            .setOngoing(false)
            .setAutoCancel(true)
            .setContentIntent(stop)
            .setDeleteIntent(stop)
            .setFullScreenIntent(screen, true)
            .addAction(0, ctx.getString(R.string.stop_adhan), stop)
            .build()
    }

    // إشعار التحديث: بيوديك على تنزيل آخر نسخة، وفيه زرار بيفتح قائمة كل النسخ في المتصفح
    fun showUpdate(ctx: Context, version: String) {
        ensureChannels(ctx)
        if (!canNotify(ctx)) return
        val view = Intent(Intent.ACTION_VIEW, Uri.parse(ctx.getString(R.string.update_url)))
        val pi = PendingIntent.getActivity(ctx, 2, view, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val all = PendingIntent.getActivity(
            ctx, 4,
            Intent(Intent.ACTION_VIEW, Uri.parse(ctx.getString(R.string.releases_url))),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val text = if (version.isEmpty()) ctx.getString(R.string.update_text)
        else ctx.getString(R.string.update_text_version, version.removePrefix("android-"))
        val n = NotificationCompat.Builder(ctx, CH_UPDATE)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(ctx.getString(R.string.update_title))
            .setContentText(text)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .addAction(0, ctx.getString(R.string.all_versions), all)
            .build()
        try {
            NotificationManagerCompat.from(ctx).notify(UPDATE_ID, n)
        } catch (e: SecurityException) {
            /* مفيش صلاحية إشعارات */
        }
    }

    // تنبيه إن جدول الأذان قرب يخلص (بيحصل بس لو التطبيق ما اتفتحش أسبوعين)
    fun showRenewSchedule(ctx: Context) {
        ensureChannels(ctx)
        if (!canNotify(ctx)) return
        val n = NotificationCompat.Builder(ctx, CH_PRAYER)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(ctx.getString(R.string.renew_title))
            .setContentText(ctx.getString(R.string.renew_text))
            .setAutoCancel(true)
            .setContentIntent(openApp(ctx))
            .build()
        try {
            NotificationManagerCompat.from(ctx).notify(RENEW_ID, n)
        } catch (e: SecurityException) {
            /* مفيش صلاحية إشعارات */
        }
    }

    private const val UPDATE_ID = 4102
    private const val RENEW_ID = 4103

    private fun openApp(ctx: Context): PendingIntent = PendingIntent.getActivity(
        ctx, 0, Intent(ctx, MainActivity::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )
}
