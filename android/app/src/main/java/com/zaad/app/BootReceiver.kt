package com.zaad.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

// الإنذارات بتتمسح مع الريستart أو تحديث التطبيق أو تغيير الوقت، فبنعيد جدولتها من آخر payload اتحفظ
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED -> AdhanScheduler.restoreSaved(ctx)
        }
    }
}
