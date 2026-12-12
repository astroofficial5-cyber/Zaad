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
            ContextCompat.startForegroundService(ctx, svc)
        } else {
            Notifications.showPrayer(ctx, label)
        }
    }
}
