package com.zaad.app

import android.app.Notification
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.ServiceCompat
import java.io.File

// بيشغل ملف الأذان كاملاً بصوت الوسائط (USAGE_MEDIA)، وبيوقف بعد انتهائه أو بعد 5 دقايق كحد أقصى.
class AdhanService : Service() {
    private var player: MediaPlayer? = null
    private val handler = Handler(Looper.getMainLooper())
    private val stopLater = Runnable { stopSelf() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }
        val label = intent?.getStringExtra(AdhanScheduler.EXTRA_LABEL) ?: getString(R.string.prayer_now)
        val muezzin = intent?.getStringExtra(AdhanScheduler.EXTRA_MUEZZIN)

        Notifications.ensureChannels(this)
        val notif: Notification = Notifications.playingNotification(this, label)
        ServiceCompat.startForeground(this, NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)

        play(muezzin)
        return START_NOT_STICKY
    }

    private fun play(muezzin: String?) {
        val store = AdhanStore(this)
        val file: File? = when {
            muezzin == null -> null
            muezzin.startsWith("builtin:") -> store.builtinFile(muezzin.removePrefix("builtin:"))
            else -> store.localFile(muezzin)
        } ?: store.builtinFile("egypt") ?: store.builtinFile("takbir")

        if (file == null) {
            stopSelf()
            return
        }
        try {
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    // صوت الوسائط مش صوت المنبه: الأذان بيطلع بصوته الطبيعي وبمستوى الميديا
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            mp.setDataSource(file.absolutePath)
            mp.setOnCompletionListener { stopSelf() }
            mp.setOnErrorListener { _, _, _ ->
                stopSelf()
                true
            }
            mp.prepare()
            mp.start()
            player = mp
            handler.postDelayed(stopLater, MAX_MS)
        } catch (e: Exception) {
            stopSelf()
        }
    }

    override fun onDestroy() {
        handler.removeCallbacks(stopLater)
        player?.let {
            try {
                it.stop()
            } catch (e: Exception) {
                /* كان واقف أصلاً */
            }
            it.release()
        }
        player = null
        super.onDestroy()
    }

    companion object {
        const val NOTIF_ID = 4101
        const val MAX_MS = 5 * 60 * 1000L
        const val ACTION_STOP = "com.zaad.app.STOP_ADHAN"
    }
}
