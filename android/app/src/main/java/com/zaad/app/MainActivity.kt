package com.zaad.app

import android.Manifest
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.webkit.WebViewAssetLoader
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

// الغلاف: بيحمّل الموقع المبني (assets/web) داخل WebView، ويوفر جسر AndroidAdhan للجدولة والملفات والتحديث.
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var store: AdhanStore

    private val pickLauncher = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null && store.importFile(uri) != null) notifyFilesChanged()
    }

    private val notifLauncher = registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ -> }

    // تصدير واستيراد الإعدادات: ملف JSON المستخدم بيختار مكانه بنفسه (مفيش صلاحية تخزين مطلوبة)
    private var pendingExport: String? = null
    private var pendingImport: String? = null

    private val exportLauncher =
        registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
            val text = pendingExport
            pendingExport = null
            if (uri == null || text == null) return@registerForActivityResult
            val ok = try {
                contentResolver.openOutputStream(uri)?.use { it.write(text.toByteArray(Charsets.UTF_8)) }
                true
            } catch (e: Exception) {
                false
            }
            Toast.makeText(
                this,
                getString(if (ok) R.string.export_done else R.string.export_failed),
                Toast.LENGTH_SHORT
            ).show()
        }

    private val importLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri == null) return@registerForActivityResult
            pendingImport = try {
                contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            } catch (e: Exception) {
                null
            }
            web.evaluateJavascript("window.dispatchEvent(new Event('settings-file-chosen'))", null)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = AdhanStore(this)
        Notifications.ensureChannels(this)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this)
        setContentView(web)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.setBackgroundColor(0xFFF7F3EC.toInt())
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            // الروابط الخارجية (مثل tanzil.net أو صفحة النسخ) بتفتح في المتصفح، مش جوه التطبيق
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == "appassets.androidplatform.net") return false
                openExternal(request.url.toString())
                return true
            }
        }
        web.addJavascriptInterface(AdhanBridge(this, store), "AndroidAdhan")
        web.loadUrl("https://appassets.androidplatform.net/assets/web/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (web.canGoBack()) web.goBack() else finish()
            }
        })

        scheduleWeeklyUpdate()
        requestNotifications()
        maybeAskBattery()
    }

    // الصفحة بتعيد فحص الأذونات لما ترجع من إعدادات النظام
    override fun onResume() {
        super.onResume()
        if (::web.isInitialized) web.evaluateJavascript("window.dispatchEvent(new Event('native-resume'))", null)
    }

    fun openPicker() = runOnUiThread { pickLauncher.launch(arrayOf("audio/*")) }

    fun exportSettings(json: String) = runOnUiThread {
        pendingExport = json
        val name = "zaad-settings-" + SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()) + ".json"
        exportLauncher.launch(name)
    }

    fun pickSettingsFile() = runOnUiThread {
        importLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
    }

    // بترجع نص الملف اللي المستخدم اختاره مرة واحدة، وبعدها بتتفضى
    fun takeImportedSettings(): String {
        val text = pendingImport ?: ""
        pendingImport = null
        return text
    }

    fun requestNotifications() {
        if (Build.VERSION.SDK_INT >= 33) runOnUiThread { notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) }
    }

    fun notifyFilesChanged() = runOnUiThread {
        web.evaluateJavascript("window.dispatchEvent(new Event('adhan-files-changed'))", null)
    }

    fun isIgnoringBatteryOptimizations(): Boolean = try {
        val pm = getSystemService(PowerManager::class.java)
        pm.isIgnoringBatteryOptimizations(packageName)
    } catch (e: Exception) {
        true
    }

    fun requestIgnoreBatteryOptimizations() = runOnUiThread {
        try {
            startActivity(
                Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))
            )
        } catch (e: Exception) {
            openAppSettings()
        }
    }

    fun openExactAlarmSettings() = runOnUiThread {
        if (Build.VERSION.SDK_INT >= 31) {
            try {
                startActivity(
                    Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName"))
                )
            } catch (e: Exception) {
                openAppSettings()
            }
        }
    }

    private fun openAppSettings() {
        try {
            startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        } catch (e: Exception) {
            /* مفيش شاشة إعدادات */
        }
    }

    // بس روابط المشروع نفسه (صفحة النسخ وتنزيل الأبك)، عشان الصفحة ما تفتحش أي حاجة عشوائية
    fun openExternal(url: String) = runOnUiThread {
        if (!url.startsWith("https://github.com/astroofficial5-cyber/Zaad")) return@runOnUiThread
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (e: Exception) {
            /* مفيش متصفح */
        }
    }

    // أول تشغيل: بنشرح مرة واحدة ليه التطبيق محتاج يستثنى من تحسين البطارية
    private fun maybeAskBattery() {
        if (isIgnoringBatteryOptimizations()) return
        val prefs = getSharedPreferences("zaad_app", MODE_PRIVATE)
        if (prefs.getBoolean("battery_asked", false)) return
        prefs.edit().putBoolean("battery_asked", true).apply()
        AlertDialog.Builder(this)
            .setTitle(getString(R.string.battery_title))
            .setMessage(getString(R.string.battery_text))
            .setPositiveButton(getString(R.string.battery_allow)) { _, _ -> requestIgnoreBatteryOptimizations() }
            .setNegativeButton(getString(R.string.battery_later), null)
            .show()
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
