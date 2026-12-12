package com.zaad.app

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

// تخزين ملفات الأذان (المدمجة والمحلية) وجدولة الأذان المحفوظة لإعادة الجدولة بعد الريستart.
class AdhanStore(private val ctx: Context) {
    private val prefs = ctx.getSharedPreferences("zaad_adhan", Context.MODE_PRIVATE)
    private val dir = File(ctx.filesDir, "adhan").apply { mkdirs() }

    private val builtinFiles = mapOf(
        "makkah" to "makkah.mp3",
        "madinah" to "madinah.mp3",
        "egypt" to "adhan-masri.mp3",
        "takbir" to "takbir.mp3",
    )

    fun listFiles(): JSONArray = JSONArray(prefs.getString("files", "[]") ?: "[]")

    private fun saveFiles(arr: JSONArray) {
        prefs.edit().putString("files", arr.toString()).apply()
    }

    // بينسخ الملف المختار لمساحة التطبيق، ويرجّع معرّفه أو null لو فشل
    fun importFile(uri: Uri): String? {
        return try {
            val name = displayName(uri) ?: "أذان"
            val id = UUID.randomUUID().toString()
            val target = File(dir, "$id.mp3")
            val input = ctx.contentResolver.openInputStream(uri) ?: return null
            input.use { src -> target.outputStream().use { src.copyTo(it) } }
            val arr = listFiles()
            arr.put(JSONObject().put("id", id).put("name", name))
            saveFiles(arr)
            id
        } catch (e: Exception) {
            null
        }
    }

    private fun displayName(uri: Uri): String? {
        ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
            val i = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (c.moveToFirst() && i >= 0) return c.getString(i)
        }
        return null
    }

    fun deleteFile(id: String) {
        File(dir, "$id.mp3").delete()
        val arr = listFiles()
        val out = JSONArray()
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            if (o.getString("id") != id) out.put(o)
        }
        saveFiles(out)
    }

    fun localFile(id: String): File? = File(dir, "$id.mp3").takeIf { it.exists() }

    // المؤذن المدمج بيتنسخ من الأصول أول مرة، لأن MediaPlayer مش بيقرا الأصول المضغوطة بالـ file descriptor
    fun builtinFile(key: String): File? {
        val name = builtinFiles[key] ?: return null
        val target = File(ctx.filesDir, "builtin/$name")
        if (!target.exists()) {
            target.parentFile?.mkdirs()
            try {
                ctx.assets.open("web/audio/adhan/$name").use { src ->
                    target.outputStream().use { src.copyTo(it) }
                }
            } catch (e: Exception) {
                return null
            }
        }
        return target
    }

    fun saveSchedule(json: String?) {
        prefs.edit().putString("schedule", json).apply()
    }

    fun loadSchedule(): String? = prefs.getString("schedule", null)
}
