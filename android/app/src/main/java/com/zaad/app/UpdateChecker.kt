package com.zaad.app

import android.content.Context
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

// فحص نسخ التطبيق المنشورة على GitHub: آخر نسخة، وقائمة كل النسخ القديمة اللي لسه موجودة.
// كل نسخة بتتنشر كـ release لوحدها بتاج android-<رقم البناء>، والرقم ده هو نفسه versionCode.
object UpdateChecker {
    private const val API = "https://api.github.com/repos/astroofficial5-cyber/Zaad/releases?per_page=60"
    private const val FALLBACK_URL = "https://github.com/astroofficial5-cyber/Zaad/releases/latest/download/zaad.apk"
    private const val CACHE_MS = 6 * 60 * 60 * 1000L

    fun installedVersion(ctx: Context): Pair<Int, String> {
        return try {
            val info = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
            @Suppress("DEPRECATION")
            val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode.toInt() else info.versionCode
            code to (info.versionName ?: "")
        } catch (e: Exception) {
            0 to ""
        }
    }

    fun versionCode(tag: String): Int = tag.filter { it.isDigit() }.toIntOrNull() ?: 0

    // force=false بيستخدم نتيجة محفوظة لو عمرها أقل من 6 ساعات
    fun check(ctx: Context, force: Boolean): JSONObject {
        val (currentCode, currentName) = installedVersion(ctx)
        val out = JSONObject()
            .put("currentCode", currentCode)
            .put("currentName", currentName)
            .put("hasUpdate", false)
            .put("releases", JSONArray())

        val prefs = ctx.getSharedPreferences("zaad_update", Context.MODE_PRIVATE)
        val cached = prefs.getString("releases", null)
        val cachedAt = prefs.getLong("at", 0L)
        val fresh = cached != null && System.currentTimeMillis() - cachedAt < CACHE_MS
        if (!force && fresh) return fill(out, JSONArray(cached))

        val body = fetch(API)
        if (body == null) {
            // مفيش نت: بنستخدم آخر نتيجة محفوظة لو موجودة
            if (cached != null) return fill(out, JSONArray(cached)).put("offline", true)
            return out.put("error", "network")
        }
        return try {
            val arr = JSONArray(body)
            prefs.edit().putString("releases", arr.toString()).putLong("at", System.currentTimeMillis()).apply()
            fill(out, arr)
        } catch (e: Exception) {
            out.put("error", "parse")
        }
    }

    // بيحول رد GitHub لشكل بسيط للواجهة: كل نسخة بتاريخها ورابط الأبك
    private fun fill(out: JSONObject, releases: JSONArray): JSONObject {
        val list = JSONArray()
        var latestCode = 0
        var latestTag = ""
        var latestDate = ""
        var latestUrl = FALLBACK_URL
        for (i in 0 until releases.length()) {
            val r = releases.optJSONObject(i) ?: continue
            if (r.optBoolean("draft", false)) continue
            val tag = r.optString("tag_name", "")
            if (!tag.startsWith("android-")) continue
            val code = versionCode(tag)
            var url = ""
            val assets = r.optJSONArray("assets")
            if (assets != null) {
                for (j in 0 until assets.length()) {
                    val a = assets.optJSONObject(j) ?: continue
                    if (a.optString("name") == "zaad.apk") url = a.optString("browser_download_url", "")
                }
            }
            if (url.isEmpty()) continue
            val date = r.optString("published_at", "").take(10)
            list.put(
                JSONObject()
                    .put("tag", tag)
                    .put("code", code)
                    .put("date", date)
                    .put("url", url)
            )
            if (code > latestCode) {
                latestCode = code
                latestTag = tag
                latestDate = date
                latestUrl = url
            }
        }
        val current = out.optInt("currentCode", 0)
        return out
            .put("releases", list)
            .put("latestTag", latestTag)
            .put("latestCode", latestCode)
            .put("latestDate", latestDate)
            .put("url", latestUrl)
            .put("hasUpdate", latestCode > current)
    }

    private fun fetch(url: String): String? {
        var conn: HttpURLConnection? = null
        return try {
            conn = (URL(url).openConnection() as HttpURLConnection).apply {
                connectTimeout = 10000
                readTimeout = 15000
                requestMethod = "GET"
                setRequestProperty("Accept", "application/vnd.github+json")
                setRequestProperty("User-Agent", "zaad-android")
            }
            if (conn.responseCode != 200) null
            else conn.inputStream.bufferedReader().use { it.readText() }
        } catch (e: Exception) {
            null
        } finally {
            try {
                conn?.disconnect()
            } catch (e: Exception) {
                /* مفيش اتصال مفتوح */
            }
        }
    }
}
