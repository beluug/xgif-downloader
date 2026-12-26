package com.xgif.downloader.model

enum class MediaType(val label: String) {
    GIF("GIF 动图"),
    VIDEO("视频"),
    PHOTO("图片")
}

data class MediaItem(
    val index: Int,
    val type: MediaType,
    val url: String,
    val thumbnailUrl: String?,
    val width: Int = 0,
    val height: Int = 0,
    val durationSec: Double? = null
)

data class TweetResult(
    val tweetId: String,
    val authorName: String,
    val authorHandle: String,
    val text: String,
    val media: List<MediaItem>,
    val source: String
)

enum class DownloadScope(val label: String) {
    FOLLOW_LINK("跟随链接"),
    ALL_MEDIA("全部媒体")
}

enum class DownloadMode(val label: String) {
    SMART("智能识别"),
    GIF("转为 GIF"),
    VIDEO_ONLY("仅存视频 MP4")
}

enum class GifQualityPreset(
    val label: String,
    val subtitle: String,
    val maxWidth: Int,
    val fps: Int,
    val bayerScale: Int
) {
    HIGH("高画质", "原宽 · 20fps", maxWidth = 0, fps = 20, bayerScale = 2),
    BALANCED("均衡推荐", "480p · 15fps", maxWidth = 480, fps = 15, bayerScale = 3),
    COMPACT("轻量表情", "320p · 12fps", maxWidth = 320, fps = 12, bayerScale = 4)
}

data class SavedRecord(
    val id: String,
    val title: String,
    val fileName: String,
    val mimeType: String,
    val contentUri: String,
    val sizeBytes: Long,
    val createdAt: Long,
    val thumbnailUrl: String? = null
)
