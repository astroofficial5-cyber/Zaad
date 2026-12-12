package com.zaad.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

// الإنذارات بتتمسح مع الريستart، فبنعيد جدولتها من آخر payload اتحفظ
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) AdhanScheduler.restoreSaved(ctx)
    }
}
