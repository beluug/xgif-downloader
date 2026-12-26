package com.xgif.downloader.storage

import android.content.Context
import com.xgif.downloader.model.SavedRecord
import org.json.JSONArray
import org.json.JSONObject

class HistoryStore(context: Context) {

    private val prefs = context.getSharedPreferences("xgif_history", Context.MODE_PRIVATE)

    fun loadAll(): List<SavedRecord> {
        val raw = prefs.getString(KEY_RECORDS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    add(
                        SavedRecord(
                            id = o.optString("id"),
                            title = o.optString("title"),
                            fileName = o.optString("fileName"),
                            mimeType = o.optString("mimeType"),
                            contentUri = o.optString("contentUri"),
                            sizeBytes = o.optLong("sizeBytes", 0L),
                            createdAt = o.optLong("createdAt", 0L),
                            thumbnailUrl = o.optString("thumbnailUrl", "").ifBlank { null }
                        )
                    )
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun addRecord(record: SavedRecord): List<SavedRecord> {
        val updated = (listOf(record) + loadAll()).take(50)
        saveAll(updated)
        return updated
    }

    fun removeRecord(id: String): List<SavedRecord> {
        val updated = loadAll().filterNot { it.id == id }
        saveAll(updated)
        return updated
    }

    fun clearAll(): List<SavedRecord> {
        prefs.edit().remove(KEY_RECORDS).apply()
        return emptyList()
    }

    private fun saveAll(records: List<SavedRecord>) {
        val arr = JSONArray()
        records.forEach { r ->
            arr.put(
                JSONObject().apply {
                    put("id", r.id)
                    put("title", r.title)
                    put("fileName", r.fileName)
                    put("mimeType", r.mimeType)
                    put("contentUri", r.contentUri)
                    put("sizeBytes", r.sizeBytes)
                    put("createdAt", r.createdAt)
                    if (!r.thumbnailUrl.isNullOrBlank()) {
                        put("thumbnailUrl", r.thumbnailUrl)
                    }
                }
            )
        }
        prefs.edit().putString(KEY_RECORDS, arr.toString()).apply()
    }

    companion object {
        private const val KEY_RECORDS = "records_json"
    }
}
