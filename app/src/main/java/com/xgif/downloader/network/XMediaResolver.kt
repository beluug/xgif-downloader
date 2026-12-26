package com.xgif.downloader.network

import com.xgif.downloader.model.MediaItem
import com.xgif.downloader.model.MediaType
import com.xgif.downloader.model.TweetResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlin.coroutines.coroutineContext
import kotlin.math.PI

class XMediaResolver {

    val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .followRedirects(true)
        .followSslRedirects(true)
        .build()

    suspend fun resolveTweet(tweetId: String): TweetResult = withContext(Dispatchers.IO) {
        val errors = mutableListOf<String>()

        try {
            fetchFromFxTwitter(tweetId)?.let { return@withContext it }
        } catch (e: Exception) {
            errors += "FxTwitter: ${e.message}"
        }

        try {
            fetchFromVxTwitter(tweetId)?.let { return@withContext it }
        } catch (e: Exception) {
            errors += "VxTwitter: ${e.message}"
        }

        try {
            fetchFromSyndication(tweetId)?.let { return@withContext it }
        } catch (e: Exception) {
            errors += "Syndication: ${e.message}"
        }

        val detail = errors.joinToString(" | ")
        throw IOException("解析失败：未找到公开媒体或网络不可达。请确认帖子为公开状态，且当前网络可访问 X / 海外接口。\n($detail)")
    }

    private fun httpGetJson(url: String): JSONObject {
        val req = Request.Builder()
            .url(url)
            .header("User-Agent", "XGifAndroid/1.0 (+https://github.com)")
            .header("Accept", "application/json")
            .build()
        client.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) {
                throw IOException("HTTP ${resp.code}")
            }
            val body = resp.body?.string() ?: throw IOException("Empty body")
            return JSONObject(body)
        }
    }

    private fun fetchFromFxTwitter(tweetId: String): TweetResult? {
        val root = httpGetJson("https://api.fxtwitter.com/i/status/$tweetId")
        val tweet = root.optJSONObject("tweet") ?: return null
        val author = tweet.optJSONObject("author")
        val authorName = author?.optString("name", "").orEmpty()
        val authorHandle = author?.optString("screen_name", "").orEmpty()
        val text = tweet.optString("text", "")

        val mediaObj = tweet.optJSONObject("media")
            ?: tweet.optJSONObject("quote")?.optJSONObject("media")
            ?: return null
        val items = mutableListOf<MediaItem>()

        val allArr = mediaObj.optJSONArray("all")
        if (allArr != null && allArr.length() > 0) {
            for (i in 0 until allArr.length()) {
                val m = allArr.optJSONObject(i) ?: continue
                parseFxMediaItem(m, items.size + 1)?.let { items += it }
            }
        } else {
            val videos = mediaObj.optJSONArray("videos")
            if (videos != null) {
                for (i in 0 until videos.length()) {
                    val m = videos.optJSONObject(i) ?: continue
                    parseFxMediaItem(m, items.size + 1)?.let { items += it }
                }
            }
            val photos = mediaObj.optJSONArray("photos")
            if (photos != null) {
                for (i in 0 until photos.length()) {
                    val m = photos.optJSONObject(i) ?: continue
                    parseFxMediaItem(m, items.size + 1)?.let { items += it }
                }
            }
        }

        if (items.isEmpty()) return null
        return TweetResult(
            tweetId = tweetId,
            authorName = authorName.ifBlank { "X User" },
            authorHandle = authorHandle,
            text = text,
            media = items,
            source = "FxTwitter"
        )
    }

    private fun parseFxMediaItem(m: JSONObject, index: Int): MediaItem? {
        val rawType = m.optString("type", "").lowercase()
        val type = when (rawType) {
            "gif", "animated_gif" -> MediaType.GIF
            "video" -> MediaType.VIDEO
            "photo", "image" -> MediaType.PHOTO
            else -> return null
        }

        val bestUrl = if (type == MediaType.GIF || type == MediaType.VIDEO) {
            pickBestMp4Format(m.optJSONArray("formats")) ?: m.optString("url", "")
        } else {
            m.optString("url", "")
        }
        if (bestUrl.isBlank()) return null

        val duration = if (m.has("duration") && !m.isNull("duration")) {
            m.optDouble("duration", -1.0).takeIf { it > 0 }
        } else null

        return MediaItem(
            index = index,
            type = type,
            url = bestUrl,
            thumbnailUrl = m.optString("thumbnail_url", "").ifBlank {
                if (type == MediaType.PHOTO) bestUrl else null
            },
            width = m.optInt("width", 0),
            height = m.optInt("height", 0),
            durationSec = duration
        )
    }

    private fun pickBestMp4Format(formats: JSONArray?): String? {
        if (formats == null || formats.length() == 0) return null
        var bestUrl: String? = null
        var bestBitrate = -1L
        for (i in 0 until formats.length()) {
            val f = formats.optJSONObject(i) ?: continue
            val url = f.optString("url", "")
            val container = f.optString("container", "").lowercase()
            if (url.isBlank()) continue
            if (container == "m3u8" || url.contains(".m3u8", ignoreCase = true)) continue
            val isMp4 = container == "mp4" || url.contains(".mp4", ignoreCase = true)
            if (!isMp4) continue
            val bitrate = f.optLong("bitrate", 0L)
            if (bitrate >= bestBitrate) {
                bestBitrate = bitrate
                bestUrl = url
            }
        }
        return bestUrl
    }

    private fun fetchFromVxTwitter(tweetId: String): TweetResult? {
        val root = httpGetJson("https://api.vxtwitter.com/i/status/$tweetId")
        val mediaExt = root.optJSONArray("media_extended") ?: return null
        val items = mutableListOf<MediaItem>()

        for (i in 0 until mediaExt.length()) {
            val m = mediaExt.optJSONObject(i) ?: continue
            val rawType = m.optString("type", "").lowercase()
            val type = when (rawType) {
                "gif", "animated_gif" -> MediaType.GIF
                "video" -> MediaType.VIDEO
                "image", "photo" -> MediaType.PHOTO
                else -> continue
            }
            val url = m.optString("url", "")
            if (url.isBlank()) continue
            val size = m.optJSONObject("size")
            val durationMs = m.optDouble("duration_millis", -1.0)
            items += MediaItem(
                index = items.size + 1,
                type = type,
                url = url,
                thumbnailUrl = m.optString("thumbnail_url", "").ifBlank {
                    if (type == MediaType.PHOTO) url else null
                },
                width = size?.optInt("width", 0) ?: 0,
                height = size?.optInt("height", 0) ?: 0,
                durationSec = if (durationMs > 0) durationMs / 1000.0 else null
            )
        }

        if (items.isEmpty()) return null
        return TweetResult(
            tweetId = tweetId,
            authorName = root.optString("user_name", "X User"),
            authorHandle = root.optString("user_screen_name", ""),
            text = root.optString("text", ""),
            media = items,
            source = "VxTwitter"
        )
    }

    private fun fetchFromSyndication(tweetId: String): TweetResult? {
        val token = computeSyndicationToken(tweetId)
        val url = "https://cdn.syndication.twimg.com/tweet-result?id=$tweetId&lang=en&token=$token"
        val root = httpGetJson(url)
        val details = root.optJSONArray("mediaDetails") ?: return null
        val items = mutableListOf<MediaItem>()

        for (i in 0 until details.length()) {
            val m = details.optJSONObject(i) ?: continue
            val rawType = m.optString("type", "").lowercase()
            val type = when (rawType) {
                "animated_gif" -> MediaType.GIF
                "video" -> MediaType.VIDEO
                "photo" -> MediaType.PHOTO
                else -> continue
            }
            val mediaUrl = if (type == MediaType.PHOTO) {
                val base = m.optString("media_url_https", "")
                if (base.isNotBlank()) "$base?name=orig" else ""
            } else {
                val variants = m.optJSONObject("video_info")?.optJSONArray("variants")
                pickBestSyndicationMp4(variants) ?: ""
            }
            if (mediaUrl.isBlank()) continue

            val origInfo = m.optJSONObject("original_info")
            val durationMs = m.optJSONObject("video_info")?.optDouble("duration_millis", -1.0) ?: -1.0
            items += MediaItem(
                index = items.size + 1,
                type = type,
                url = mediaUrl,
                thumbnailUrl = m.optString("media_url_https", "").ifBlank { null },
                width = origInfo?.optInt("width", 0) ?: 0,
                height = origInfo?.optInt("height", 0) ?: 0,
                durationSec = if (durationMs > 0) durationMs / 1000.0 else null
            )
        }

        if (items.isEmpty()) return null
        val user = root.optJSONObject("user")
        return TweetResult(
            tweetId = tweetId,
            authorName = user?.optString("name", "X User").orEmpty(),
            authorHandle = user?.optString("screen_name", "").orEmpty(),
            text = root.optString("text", ""),
            media = items,
            source = "X Syndication"
        )
    }

    private fun pickBestSyndicationMp4(variants: JSONArray?): String? {
        if (variants == null) return null
        var bestUrl: String? = null
        var bestBitrate = -1L
        for (i in 0 until variants.length()) {
            val v = variants.optJSONObject(i) ?: continue
            val contentType = v.optString("content_type", "")
            val url = v.optString("url", "")
            if (contentType == "video/mp4" && url.isNotBlank()) {
                val br = v.optLong("bitrate", 0L)
                if (br >= bestBitrate) {
                    bestBitrate = br
                    bestUrl = url
                }
            }
        }
        return bestUrl
    }

    private fun computeSyndicationToken(tweetId: String): String {
        val value = (tweetId.toDouble() / 1e15) * PI
        val raw = java.lang.Long.toString(java.lang.Double.doubleToRawLongBits(value), 36)
        // Standard simplified embed token fallback
        val num = ((tweetId.toDouble() / 1e15) * PI).toString()
        return num.replace(".", "").replace("0", "").ifBlank { raw }
    }

    suspend fun downloadToFile(
        url: String,
        destFile: File,
        onProgress: (Float) -> Unit
    ): File = withContext(Dispatchers.IO) {
        val req = Request.Builder()
            .url(url)
            .header("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36")
            .build()

        client.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) {
                throw IOException("媒体下载失败 (HTTP ${resp.code})")
            }
            val body = resp.body ?: throw IOException("媒体响应为空")
            val totalBytes = body.contentLength()
            body.byteStream().use { input ->
                FileOutputStream(destFile).use { output ->
                    val buffer = ByteArray(16 * 1024)
                    var downloaded = 0L
                    while (true) {
                        coroutineContext.ensureActive()
                        val read = input.read(buffer)
                        if (read == -1) break
                        output.write(buffer, 0, read)
                        downloaded += read
                        if (totalBytes > 0) {
                            onProgress((downloaded.toFloat() / totalBytes.toFloat()).coerceIn(0f, 1f))
                        }
                    }
                    output.flush()
                }
            }
        }
        onProgress(1f)
        destFile
    }
}
