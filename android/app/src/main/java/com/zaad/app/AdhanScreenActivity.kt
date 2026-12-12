package com.zaad.app

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

// شاشة الأذان الكاملة: بتظهر فوق شاشة القفل وبتشغّل الشاشة، ومعاها زر إيقاف.
class AdhanScreenActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        @Suppress("DEPRECATION")
        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        )

        val label = intent.getStringExtra(AdhanScheduler.EXTRA_LABEL) ?: getString(R.string.prayer_now)

        val title = TextView(this).apply {
            text = label
            textSize = 32f
            setTextColor(Color.parseColor("#EFECE6"))
            gravity = Gravity.CENTER
        }
        val sub = TextView(this).apply {
            text = getString(R.string.prayer_now)
            textSize = 18f
            setTextColor(Color.parseColor("#A39E93"))
            gravity = Gravity.CENTER
        }
        val stop = Button(this).apply {
            text = getString(R.string.stop_adhan)
            setOnClickListener {
                startService(Intent(this@AdhanScreenActivity, AdhanService::class.java).setAction(AdhanService.ACTION_STOP))
                finish()
            }
        }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(48, 48, 48, 48)
            setBackgroundColor(Color.parseColor("#141311"))
            addView(title)
            addView(sub)
            addView(stop)
        }
        setContentView(root)
    }
}
