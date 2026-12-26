package com.xgif.downloader.i18n

import android.content.Context
import com.xgif.downloader.model.DownloadMode
import com.xgif.downloader.model.DownloadScope
import com.xgif.downloader.model.GifQualityPreset
import java.util.Locale

enum class AppLanguage(val code: String) {
    ZH("zh"),
    EN("en");

    fun toggled(): AppLanguage = if (this == ZH) EN else ZH
}

class LanguageStore(context: Context) {
    private val prefs = context.getSharedPreferences("xgif_prefs", Context.MODE_PRIVATE)

    fun load(): AppLanguage {
        val saved = prefs.getString(KEY_LANG, null)
        return when (saved) {
            "zh" -> AppLanguage.ZH
            "en" -> AppLanguage.EN
            else -> if (Locale.getDefault().language.equals("zh", ignoreCase = true)) {
                AppLanguage.ZH
            } else {
                AppLanguage.EN
            }
        }
    }

    fun save(lang: AppLanguage) {
        prefs.edit().putString(KEY_LANG, lang.code).apply()
    }

    companion object {
        private const val KEY_LANG = "app_language"
    }
}

data class AppStrings(
    val appTitle: String,
    val appSubtitle: String,
    val topLocalMp4: String,
    val langSwitchLabel: String,
    val historyDesc: String,
    val inputHeader: String,
    val pasteClipboard: String,
    val clearDesc: String,
    val btnSaveGif: String,
    val btnDownloadVideo: String,
    val btnCancel: String,
    val heroTip: String,
    val recentResultsTitle: String,
    val settingsTitle: String,
    val shareDefaultModeLabel: String,
    val scopeLabel: String,
    val keepMp4Title: String,
    val keepMp4Desc: String,
    val qualityPresetLabel: String,
    val historyTitle: (Int) -> String,
    val clearHistory: String,
    val emptyHistory: String,
    val mp4Tag: String,
    val shareVideo: String,
    val shareToFriend: String,
    val playInGallery: String,
    val openInGallery: String,
    val deleteRecordDesc: String,
    val errEmptyUrl: String,
    val errInvalidUrl: String,
    val errGeneric: String,
    val errLocalRead: String,
    val errLocalFailed: String,
    val statusCanceled: String,
    val statusDetecting: String,
    val statusResolving: (String) -> String,
    val statusDownloadingPhoto: (String) -> String,
    val statusDownloadingMp4ForGif: (String) -> String,
    val statusDownloadingVideo: (String) -> String,
    val statusSavingVideo: (String) -> String,
    val statusEncodingGif: (String, String) -> String,
    val statusSavingGif: (String) -> String,
    val statusDone: (Int, String) -> String,
    val statusLocalReading: String,
    val statusLocalEncoding: (String) -> String,
    val statusLocalDone: String,
    val folderBoth: String,
    val folderVideo: String,
    val folderImage: String,
    val tagPhoto: String,
    val tagGifSourceMp4: String,
    val tagVideoMp4: String,
    val tagLocalGif: (String) -> String,
    val toastNeedStorage: String,
    val toastShareFailed: String,
    val toastOpenFailed: String,
    val shareChooserTitle: (String) -> String,
    val scopeText: (DownloadScope) -> String,
    val modeText: (DownloadMode) -> String,
    val presetName: (GifQualityPreset) -> String,
    val presetChipText: (GifQualityPreset) -> String
)

private val ZhStrings = AppStrings(
    appTitle = "X GIF & 视频下载器",
    appSubtitle = "原视频直存相册 · 本地 FFmpeg 高画质转 GIF",
    topLocalMp4 = "MP4转GIF",
    langSwitchLabel = "EN",
    historyDesc = "下载记录",
    inputHeader = "粘贴 X / Twitter 帖子链接",
    pasteClipboard = "粘贴剪贴板",
    clearDesc = "清空",
    btnSaveGif = "保存为 GIF",
    btnDownloadVideo = "直接下视频",
    btnCancel = "取消当前任务",
    heroTip = "提示：「直接下视频」保存最高码率原 MP4 到相册，不转 GIF；在 X App 点「分享 → X GIF」默认自动识别（动图存 GIF、视频存 MP4）。",
    recentResultsTitle = "本次保存结果",
    settingsTitle = "下载与转码设置",
    shareDefaultModeLabel = "从 X 分享直达时的默认模式",
    scopeLabel = "下载范围",
    keepMp4Title = "转 GIF 时同时保留原 MP4",
    keepMp4Desc = "点「保存为 GIF」时额外把原始 MP4 存到 Movies/XGif",
    qualityPresetLabel = "GIF 画质档位（仅转 GIF 时生效）",
    historyTitle = { count -> "下载记录 ($count)" },
    clearHistory = "清空记录",
    emptyHistory = "暂无下载记录",
    mp4Tag = "MP4 原视频",
    shareVideo = "分享视频",
    shareToFriend = "分享给好友",
    playInGallery = "相册播放",
    openInGallery = "相册打开",
    deleteRecordDesc = "删除记录",
    errEmptyUrl = "请先粘贴 X / Twitter 帖子链接",
    errInvalidUrl = "无法识别有效的 X / Twitter 帖子链接，请检查是否包含 status/数字ID",
    errGeneric = "处理失败，请重试",
    errLocalRead = "无法读取所选视频文件",
    errLocalFailed = "本地视频转换失败",
    statusCanceled = "已取消当前任务",
    statusDetecting = "正在识别链接...",
    statusResolving = { id -> "正在解析帖子 #$id 的媒体信息..." },
    statusDownloadingPhoto = { p -> "${p}正在下载原图..." },
    statusDownloadingMp4ForGif = { p -> "${p}正在下载原始 MP4..." },
    statusDownloadingVideo = { p -> "${p}正在下载高清视频 MP4..." },
    statusSavingVideo = { p -> "${p}正在保存视频到系统相册..." },
    statusEncodingGif = { p, preset -> "${p}正在用 FFmpeg 生成高画质 GIF（$preset）..." },
    statusSavingGif = { p -> "${p}正在保存 GIF 到系统相册..." },
    statusDone = { count, folder -> "完成！已保存 $count 个文件到系统相册（$folder）" },
    statusLocalReading = "正在读取本地视频...",
    statusLocalEncoding = { preset -> "正在用 FFmpeg 转换为高画质 GIF（$preset）..." },
    statusLocalDone = "转换完成！已保存到系统相册（Pictures/XGif）",
    folderBoth = "Pictures/XGif 与 Movies/XGif",
    folderVideo = "Movies/XGif（相册视频）",
    folderImage = "Pictures/XGif（相册图片）",
    tagPhoto = "原图",
    tagGifSourceMp4 = "动图原视频 MP4",
    tagVideoMp4 = "高清视频 MP4",
    tagLocalGif = { preset -> "本地 MP4 转 GIF ($preset)" },
    toastNeedStorage = "需要存储权限才能保存到相册",
    toastShareFailed = "分享失败：文件可能已被删除",
    toastOpenFailed = "无法打开该文件，请到系统相册查看",
    shareChooserTitle = { name -> "分享 $name" },
    scopeText = { scope ->
        when (scope) {
            DownloadScope.FOLLOW_LINK -> "跟随链接"
            DownloadScope.ALL_MEDIA -> "全部媒体"
        }
    },
    modeText = { mode ->
        when (mode) {
            DownloadMode.SMART -> "智能识别"
            DownloadMode.GIF -> "转为 GIF"
            DownloadMode.VIDEO_ONLY -> "仅存视频 MP4"
        }
    },
    presetName = { preset ->
        when (preset) {
            GifQualityPreset.HIGH -> "高画质"
            GifQualityPreset.BALANCED -> "均衡推荐"
            GifQualityPreset.COMPACT -> "轻量表情"
        }
    },
    presetChipText = { preset ->
        when (preset) {
            GifQualityPreset.HIGH -> "高画质 (原宽 · 20fps)"
            GifQualityPreset.BALANCED -> "均衡推荐 (480p · 15fps)"
            GifQualityPreset.COMPACT -> "轻量表情 (320p · 12fps)"
        }
    }
)

private val EnStrings = AppStrings(
    appTitle = "X GIF & Video",
    appSubtitle = "Direct HD MP4 · Local FFmpeg GIF Encoder",
    topLocalMp4 = "MP4→GIF",
    langSwitchLabel = "中文",
    historyDesc = "History",
    inputHeader = "Paste X / Twitter post link",
    pasteClipboard = "Paste",
    clearDesc = "Clear",
    btnSaveGif = "Save as GIF",
    btnDownloadVideo = "Download Video",
    btnCancel = "Cancel Task",
    heroTip = "Tip: \"Download Video\" saves raw HD MP4 directly without converting to GIF. Sharing from X App defaults to Smart mode (GIF → .gif, Video → .mp4).",
    recentResultsTitle = "Saved Results",
    settingsTitle = "Download & Encoding Settings",
    shareDefaultModeLabel = "Default mode when sharing from X App",
    scopeLabel = "Download Scope",
    keepMp4Title = "Also keep original MP4 when saving GIF",
    keepMp4Desc = "Saves the raw MP4 to Movies/XGif alongside the GIF",
    qualityPresetLabel = "GIF Quality Preset (GIF conversion only)",
    historyTitle = { count -> "History ($count)" },
    clearHistory = "Clear All",
    emptyHistory = "No downloads yet",
    mp4Tag = "MP4 Video",
    shareVideo = "Share Video",
    shareToFriend = "Share",
    playInGallery = "Play",
    openInGallery = "Open",
    deleteRecordDesc = "Delete record",
    errEmptyUrl = "Please paste an X / Twitter post link first",
    errInvalidUrl = "Invalid X / Twitter post link (missing status/<id>)",
    errGeneric = "Processing failed. Please try again.",
    errLocalRead = "Failed to read the selected video file",
    errLocalFailed = "Local video conversion failed",
    statusCanceled = "Task canceled",
    statusDetecting = "Parsing link...",
    statusResolving = { id -> "Resolving media for post #$id..." },
    statusDownloadingPhoto = { p -> "${p}Downloading original image..." },
    statusDownloadingMp4ForGif = { p -> "${p}Downloading source MP4..." },
    statusDownloadingVideo = { p -> "${p}Downloading HD MP4 video..." },
    statusSavingVideo = { p -> "${p}Saving video to Gallery..." },
    statusEncodingGif = { p, preset -> "${p}Encoding GIF with FFmpeg ($preset)..." },
    statusSavingGif = { p -> "${p}Saving GIF to Gallery..." },
    statusDone = { count, folder -> "Done! Saved $count file(s) to Gallery ($folder)" },
    statusLocalReading = "Reading local video...",
    statusLocalEncoding = { preset -> "Converting to GIF with FFmpeg ($preset)..." },
    statusLocalDone = "Done! Saved GIF to Gallery (Pictures/XGif)",
    folderBoth = "Pictures/XGif & Movies/XGif",
    folderVideo = "Movies/XGif",
    folderImage = "Pictures/XGif",
    tagPhoto = "Original Photo",
    tagGifSourceMp4 = "GIF Source MP4",
    tagVideoMp4 = "HD Video MP4",
    tagLocalGif = { preset -> "Local MP4 to GIF ($preset)" },
    toastNeedStorage = "Storage permission is required to save to Gallery",
    toastShareFailed = "Share failed: file may have been deleted",
    toastOpenFailed = "Cannot open file. Check your Gallery app.",
    shareChooserTitle = { name -> "Share $name" },
    scopeText = { scope ->
        when (scope) {
            DownloadScope.FOLLOW_LINK -> "Follow Link"
            DownloadScope.ALL_MEDIA -> "All Media"
        }
    },
    modeText = { mode ->
        when (mode) {
            DownloadMode.SMART -> "Smart"
            DownloadMode.GIF -> "Save GIF"
            DownloadMode.VIDEO_ONLY -> "Video MP4"
        }
    },
    presetName = { preset ->
        when (preset) {
            GifQualityPreset.HIGH -> "High"
            GifQualityPreset.BALANCED -> "Balanced"
            GifQualityPreset.COMPACT -> "Compact"
        }
    },
    presetChipText = { preset ->
        when (preset) {
            GifQualityPreset.HIGH -> "High (Orig · 20fps)"
            GifQualityPreset.BALANCED -> "Balanced (480p · 15fps)"
            GifQualityPreset.COMPACT -> "Compact (320p · 12fps)"
        }
    }
)

fun stringsFor(language: AppLanguage): AppStrings =
    if (language == AppLanguage.ZH) ZhStrings else EnStrings
