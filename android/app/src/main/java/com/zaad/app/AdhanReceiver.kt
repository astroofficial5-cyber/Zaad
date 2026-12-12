package com.zaad.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

// بيتنادى من الإنذار في وقت الصلاة: بيشغل خدمة الأذان، أو بيعرض تنبيه بس لو الصوت مقفول.
class AdhanReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val label = intent.getStringExtra(AdhanScheduler.EXTRA_LABEL) ?: ctx.getString(R.string.prayer_now)
        val muezzin = intent.getStringExtra(AdhanScheduler.EXTRA_MUEZZIN)
        val play = intent.getBooleanExtra(AdhanScheduler.EXTRA_PLAY, false)

        if (play) {
            val svc = Intent(ctx, AdhanService::class.java)
                .putExtra(AdhanScheduler.EXTRA_LABEL, label)
                .putExtra(AdhanScheduler.EXTRA_MUEZZIN, muezzin)
            try {
                ContextCompat.startForegroundService(ctx, svc)
            } catch (e: Exception) {
                // النظام رفض تشغيل الخدمة (نادر مع إنذار الساعة): تنبيه بدل الصوت
                Notifications.showPrayer(ctx, label)
            }
        } else {
            Notifications.showPrayer(ctx, label)
        }

        // بعد كل أذان بنعيد جدولة اللي جاي، فالجدول بيتجدد حتى لو التطبيق ما اتفتحش تاني
        val left = AdhanScheduler.restoreSaved(ctx)
        // الجدول بيغطي أسبوعين. لو قرب يخلص، بنطلب من المستخدم يفتح التطبيق عشان يتجدد
        if (left in 1..6) Notifications.showRenewSchedule(ctx)
    }
}
