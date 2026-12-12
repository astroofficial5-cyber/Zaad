package com.zaad.app

import android.app.Notification
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.ServiceCompat
import java.io.File

// بيشغل ملف الأذان كاملاً بصوت المنبه (USAGE_ALARM)، وبيوقف بعد انتهائه أو بعد 5 دقايق كحد أقصى.
class AdhanService : Service() {
    private var player: MediaPlayer? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var focus: AudioFocusRequest? = null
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

        holdAwake()
        play(muezzin)
        return START_NOT_STICKY
    }

    // الشاشة ممكن تكون نايمة والتطبيق مقفول: بنمسك CPU لحد ما الأذان يخلص
    private fun holdAwake() {
        try {
            val pm = getSystemService(PowerManager::class.java)
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "zaad:adhan").apply {
                setReferenceCounted(false)
                acquire(MAX_MS + 60_000L)
            }
        } catch (e: Exception) {
            /* مش مشكلة: الخدمة في المقدمة في الغالب */
        }
    }

    private fun requestFocus() {
        try {
            val am = getSystemService(AudioManager::class.java)
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attrs)
                .setOnAudioFocusChangeListener { }
                .build()
            am.requestAudioFocus(req)
            focus = req
        } catch (e: Exception) {
            /* الصوت بيشتغل عادي من غير focus */
        }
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
        requestFocus()
        try {
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    // صوت المنبه: الأذان بيطلع على مستوى صوت المنبه وبيوصل حتى في الوضع الصامت
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            mp.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK)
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
        try {
            focus?.let { getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }
        } catch (e: Exception) {
            /* مفيش focus ممسوك */
        }
        focus = null
        try {
            wakeLock?.let { if (it.isHeld) it.release() }
        } catch (e: Exception) {
            /* اتحرر خلاص */
        }
        wakeLock = null
        super.onDestroy()
    }

    companion object {
        const val NOTIF_ID = 4101
        const val MAX_MS = 5 * 60 * 1000L
        const val ACTION_STOP = "com.zaad.app.STOP_ADHAN"
    }
}
