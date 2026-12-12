package com.zaad.app

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

// كل أسبوع بيبعت تنبيه فيه رابط آخر نسخة من التطبيق
class UpdateWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        Notifications.showUpdate(applicationContext)
        return Result.success()
    }
}
