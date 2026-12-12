package com.zaad.app

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

// كل أسبوع بيفحص آخر نسخة منشورة، وبيبعت تنبيه بالرابط بس لو فيه نسخة أحدث من المثبتة
class UpdateWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        val info = UpdateChecker.check(applicationContext, force = true)
        if (info.optBoolean("hasUpdate", false)) {
            Notifications.showUpdate(applicationContext, info.optString("latestTag", ""))
        }
        return Result.success()
    }
}
