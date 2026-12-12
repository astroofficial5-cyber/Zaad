package com.zaad.app

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.webkit.WebViewAssetLoader
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

// الغلاف: بيحمّل الموقع المبني (assets/web) داخل WebView، ويوفر جسر AndroidAdhan للجدولة والملفات.
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var store: AdhanStore

    private val pickLauncher = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null && store.importFile(uri) != null) notifyFilesChanged()
    }

    private val notifLauncher = registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ -> }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = AdhanStore(this)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this)
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            // الروابط الخارجية (مثل tanzil.net) بتفتح في المتصفح، مش جوه التطبيق
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == "appassets.androidplatform.net") return false
                startActivity(Intent(Intent.ACTION_VIEW, request.url))
                return true
            }
        }
        web.addJavascriptInterface(AdhanBridge(this, store), "AndroidAdhan")
        web.loadUrl("https://appassets.androidplatform.net/assets/web/index.html")

        scheduleWeeklyUpdate()
    }

    fun openPicker() = runOnUiThread { pickLauncher.launch(arrayOf("audio/*")) }

    fun requestNotifications() {
        if (Build.VERSION.SDK_INT >= 33) runOnUiThread { notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) }
    }

    fun notifyFilesChanged() = runOnUiThread {
        web.evaluateJavascript("window.dispatchEvent(new Event('adhan-files-changed'))", null)
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    // تذكير أسبوعي بالرابط لآخر نسخة (بيتشغل حتى لو التطبيق مقفول)
    private fun scheduleWeeklyUpdate() {
        val request = PeriodicWorkRequestBuilder<UpdateWorker>(7, TimeUnit.DAYS).build()
        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "zaad-weekly-update",
            ExistingPeriodicWorkPolicy.KEEP,
            request
        )
    }
}
