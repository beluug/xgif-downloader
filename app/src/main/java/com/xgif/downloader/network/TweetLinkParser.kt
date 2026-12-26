package com.xgif.downloader.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request

data class ParsedTweetLink(
    val tweetId: String,
    val mediaIndex: Int? = null, // 1-based index if URL ends with /photo/N or /video/N
    val normalizedUrl: String
)

object TweetLinkParser {

    private val urlRegex = Regex(
        """https?://[^\s<>"]+""",
        RegexOption.IGNORE_CASE
    )

    private val statusRegex = Regex(
        """https?://(?:www\.|mobile\.|m\.)?(?:x\.com|twitter\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com|fixvx\.com)/(?:[^/\s]+/status|i/status|i/web/status)/(\d+)(?:/(?:photo|video)/(\d+))?""",
        RegexOption.IGNORE_CASE
    )

    private val tcoRegex = Regex(
        """https?://t\.co/[A-Za-z0-9]+""",
        RegexOption.IGNORE_CASE
    )

    fun extractDirect(rawInput: String): ParsedTweetLink? {
        val cleaned = rawInput.trim()
        val match = statusRegex.find(cleaned) ?: return null
        val tweetId = match.groupValues[1]
        val mediaIndex = match.groupValues.getOrNull(2)?.toIntOrNull()
        return ParsedTweetLink(
            tweetId = tweetId,
            mediaIndex = mediaIndex,
            normalizedUrl = "https://x.com/i/status/$tweetId"
        )
    }

    suspend fun parse(rawInput: String, client: OkHttpClient): ParsedTweetLink? {
        extractDirect(rawInput)?.let { return it }

        // If user pasted a pure numeric tweet ID
        val trimmed = rawInput.trim()
        if (trimmed.length in 10..22 && trimmed.all { it.isDigit() }) {
            return ParsedTweetLink(
                tweetId = trimmed,
                mediaIndex = null,
                normalizedUrl = "https://x.com/i/status/$trimmed"
            )
        }

        // Resolve t.co or other shortened links by following redirects
        val candidateUrl = tcoRegex.find(rawInput)?.value ?: urlRegex.find(rawInput)?.value ?: return null
        return withContext(Dispatchers.IO) {
            try {
                val request = Request.Builder()
                    .url(candidateUrl)
                    .header("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36")
                    .get()
                    .build()
                client.newCall(request).execute().use { response ->
                    val finalUrl = response.request.url.toString()
                    extractDirect(finalUrl)
                }
            } catch (_: Exception) {
                null
            }
        }
    }
}
