package com.xgif.downloader.ui

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.xgif.downloader.i18n.AppLanguage
import com.xgif.downloader.i18n.LanguageStore
import com.xgif.downloader.i18n.stringsFor
import com.xgif.downloader.media.GifConverter
import com.xgif.downloader.media.MediaSaver
import com.xgif.downloader.model.DownloadMode
import com.xgif.downloader.model.DownloadScope
import com.xgif.downloader.model.GifQualityPreset
import com.xgif.downloader.model.MediaType
import com.xgif.downloader.model.SavedRecord
import com.xgif.downloader.model.TweetResult
import com.xgif.downloader.network.TweetLinkParser
import com.xgif.downloader.network.XMediaResolver
import com.xgif.downloader.storage.HistoryStore
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

data class MainUiState(
    val language: AppLanguage = AppLanguage.ZH,
    val urlInput: String = "",
    val scope: DownloadScope = DownloadScope.FOLLOW_LINK,
    val shareDefaultMode: DownloadMode = DownloadMode.SMART,
    val keepOriginalMp4WhenGif: Boolean = false,
    val qualityPreset: GifQualityPreset = GifQualityPreset.BALANCED,
    val isBusy: Boolean = false,
    val statusMessage: String = "",
    val progress: Float? = null,
    val errorMessage: String? = null,
    val lastTweet: TweetResult? = null,
    val recentResults: List<SavedRecord> = emptyList(),
    val history: List<SavedRecord> = emptyList()
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val resolver = XMediaResolver()
    private val historyStore = HistoryStore(application)
    private val languageStore = LanguageStore(application)

    private val _uiState = MutableStateFlow(
        MainUiState(
            language = languageStore.load(),
            history = historyStore.loadAll()
        )
    )
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    private var activeJob: Job? = null

    private fun currentStrings() = stringsFor(_uiState.value.language)

    fun toggleLanguage() {
        val next = _uiState.value.language.toggled()
        languageStore.save(next)
        _uiState.update { it.copy(language = next) }
    }

    fun onUrlChange(value: String) {
        _uiState.update { it.copy(urlInput = value, errorMessage = null) }
    }

    fun onScopeChange(scope: DownloadScope) {
        _uiState.update { it.copy(scope = scope) }
    }

    fun onShareDefaultModeChange(mode: DownloadMode) {
        _uiState.update { it.copy(shareDefaultMode = mode) }
    }

    fun onKeepOriginalMp4Change(enabled: Boolean) {
        _uiState.update { it.copy(keepOriginalMp4WhenGif = enabled) }
    }

    fun onQualityPresetChange(preset: GifQualityPreset) {
        _uiState.update { it.copy(qualityPreset = preset) }
    }

    fun handleIncomingShareText(sharedText: String) {
        val cleaned = sharedText.trim()
        if (cleaned.isBlank()) return
        _uiState.update { it.copy(urlInput = cleaned, errorMessage = null) }
        startDownload(mode = _uiState.value.shareDefaultMode, overrideInput = cleaned)
    }

    fun cancelCurrentTask() {
        activeJob?.cancel()
        activeJob = null
        val s = currentStrings()
        _uiState.update {
            it.copy(
                isBusy = false,
                statusMessage = s.statusCanceled,
                progress = null
            )
        }
    }

    fun startDownload(
        mode: DownloadMode,
        overrideInput: String? = null
    ) {
        val input = (overrideInput ?: _uiState.value.urlInput).trim()
        if (input.isBlank()) {
            _uiState.update { it.copy(errorMessage = currentStrings().errEmptyUrl) }
            return
        }

        activeJob?.cancel()
        activeJob = viewModelScope.launch {
            val snapshot = _uiState.value
            val appContext = getApplication<Application>()
            val workDir = File(appContext.cacheDir, "xgif_work_${System.currentTimeMillis()}").apply {
                mkdirs()
            }

            _uiState.update {
                it.copy(
                    isBusy = true,
                    errorMessage = null,
                    statusMessage = currentStrings().statusDetecting,
                    progress = null,
                    recentResults = emptyList()
                )
            }

            try {
                val parsed = TweetLinkParser.parse(input, resolver.client)
                    ?: throw IllegalArgumentException(currentStrings().errInvalidUrl)

                _uiState.update { it.copy(statusMessage = currentStrings().statusResolving(parsed.tweetId)) }
                val tweet = resolver.resolveTweet(parsed.tweetId)
                _uiState.update { it.copy(lastTweet = tweet) }

                val targets = when {
                    snapshot.scope == DownloadScope.FOLLOW_LINK && parsed.mediaIndex != null -> {
                        val idx = (parsed.mediaIndex - 1).coerceIn(0, tweet.media.lastIndex)
                        listOf(tweet.media[idx])
                    }
                    else -> tweet.media
                }

                val savedList = mutableListOf<SavedRecord>()
                val totalCount = targets.size
                val author = tweet.authorHandle.ifBlank { tweet.authorName }

                targets.forEachIndexed { idx, media ->
                    val prefix = if (totalCount > 1) "[${idx + 1}/$totalCount] " else ""
                    val stamp = System.currentTimeMillis()
                    val baseName = "xgif_${tweet.tweetId}_${media.index}_$stamp"

                    when (media.type) {
                        MediaType.PHOTO -> {
                            _uiState.update {
                                it.copy(statusMessage = currentStrings().statusDownloadingPhoto(prefix), progress = 0f)
                            }
                            val ext = guessImageExt(media.url)
                            val mime = if (ext == "png") "image/png" else "image/jpeg"
                            val tmpImg = File(workDir, "$baseName.$ext")
                            resolver.downloadToFile(media.url, tmpImg) { p ->
                                _uiState.update { it.copy(progress = p) }
                            }
                            val saved = MediaSaver.saveImageOrGif(
                                context = appContext,
                                sourceFile = tmpImg,
                                fileName = "$baseName.$ext",
                                mimeType = mime
                            )
                            val rec = SavedRecord(
                                id = UUID.randomUUID().toString(),
                                title = "@$author · ${currentStrings().tagPhoto}",
                                fileName = saved.fileName,
                                mimeType = saved.mimeType,
                                contentUri = saved.uri.toString(),
                                sizeBytes = saved.sizeBytes,
                                createdAt = System.currentTimeMillis(),
                                thumbnailUrl = media.thumbnailUrl
                            )
                            savedList += rec
                            val newHistory = historyStore.addRecord(rec)
                            _uiState.update { it.copy(history = newHistory, recentResults = savedList.toList()) }
                        }

                        MediaType.GIF, MediaType.VIDEO -> {
                            val shouldConvertGif = when (mode) {
                                DownloadMode.GIF -> true
                                DownloadMode.VIDEO_ONLY -> false
                                DownloadMode.SMART -> media.type == MediaType.GIF
                            }
                            val shouldSaveMp4 = !shouldConvertGif || snapshot.keepOriginalMp4WhenGif

                            _uiState.update {
                                it.copy(
                                    statusMessage = if (shouldConvertGif) {
                                        currentStrings().statusDownloadingMp4ForGif(prefix)
                                    } else {
                                        currentStrings().statusDownloadingVideo(prefix)
                                    },
                                    progress = 0f
                                )
                            }
                            val tmpMp4 = File(workDir, "$baseName.mp4")
                            val downloadWeight = if (shouldConvertGif) 0.45f else 0.95f
                            resolver.downloadToFile(media.url, tmpMp4) { p ->
                                _uiState.update { it.copy(progress = p * downloadWeight) }
                            }

                            if (shouldSaveMp4) {
                                _uiState.update { it.copy(statusMessage = currentStrings().statusSavingVideo(prefix)) }
                                val savedMp4 = MediaSaver.saveVideo(
                                    context = appContext,
                                    sourceFile = tmpMp4,
                                    fileName = "$baseName.mp4"
                                )
                                val typeLabel = if (media.type == MediaType.GIF) {
                                    currentStrings().tagGifSourceMp4
                                } else {
                                    currentStrings().tagVideoMp4
                                }
                                val rec = SavedRecord(
                                    id = UUID.randomUUID().toString(),
                                    title = "@$author · $typeLabel",
                                    fileName = savedMp4.fileName,
                                    mimeType = savedMp4.mimeType,
                                    contentUri = savedMp4.uri.toString(),
                                    sizeBytes = savedMp4.sizeBytes,
                                    createdAt = System.currentTimeMillis(),
                                    thumbnailUrl = media.thumbnailUrl
                                )
                                savedList += rec
                                val newHistory = historyStore.addRecord(rec)
                                _uiState.update { it.copy(history = newHistory, recentResults = savedList.toList()) }
                            }

                            if (shouldConvertGif) {
                                val presetLabel = currentStrings().presetName(snapshot.qualityPreset)
                                _uiState.update {
                                    it.copy(
                                        statusMessage = currentStrings().statusEncodingGif(prefix, presetLabel),
                                        progress = 0.45f
                                    )
                                }
                                val tmpGif = File(workDir, "$baseName.gif")
                                GifConverter.convertMp4ToGif(
                                    inputFile = tmpMp4,
                                    outputFile = tmpGif,
                                    preset = snapshot.qualityPreset,
                                    onProgress = { p ->
                                        _uiState.update { it.copy(progress = 0.45f + p * 0.55f) }
                                    }
                                )
                                _uiState.update { it.copy(statusMessage = currentStrings().statusSavingGif(prefix)) }
                                val savedGif = MediaSaver.saveImageOrGif(
                                    context = appContext,
                                    sourceFile = tmpGif,
                                    fileName = "$baseName.gif",
                                    mimeType = "image/gif"
                                )
                                val rec = SavedRecord(
                                    id = UUID.randomUUID().toString(),
                                    title = "@$author · GIF ($presetLabel)",
                                    fileName = savedGif.fileName,
                                    mimeType = savedGif.mimeType,
                                    contentUri = savedGif.uri.toString(),
                                    sizeBytes = savedGif.sizeBytes,
                                    createdAt = System.currentTimeMillis(),
                                    thumbnailUrl = media.thumbnailUrl
                                )
                                savedList += rec
                                val newHistory = historyStore.addRecord(rec)
                                _uiState.update { it.copy(history = newHistory, recentResults = savedList.toList()) }
                            }
                        }
                    }
                }

                val s = currentStrings()
                val hasVideo = savedList.any { it.mimeType.startsWith("video/") }
                val hasImage = savedList.any { it.mimeType.startsWith("image/") }
                val folderHint = when {
                    hasVideo && hasImage -> s.folderBoth
                    hasVideo -> s.folderVideo
                    else -> s.folderImage
                }

                _uiState.update {
                    it.copy(
                        isBusy = false,
                        progress = 1f,
                        statusMessage = s.statusDone(savedList.size, folderHint)
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        isBusy = false,
                        progress = null,
                        statusMessage = "",
                        errorMessage = e.message ?: currentStrings().errGeneric
                    )
                }
            } finally {
                workDir.deleteRecursively()
            }
        }
    }

    fun convertLocalVideo(uri: Uri) {
        activeJob?.cancel()
        activeJob = viewModelScope.launch {
            val snapshot = _uiState.value
            val appContext = getApplication<Application>()
            val workDir = File(appContext.cacheDir, "xgif_local_${System.currentTimeMillis()}").apply {
                mkdirs()
            }

            _uiState.update {
                it.copy(
                    isBusy = true,
                    errorMessage = null,
                    statusMessage = currentStrings().statusLocalReading,
                    progress = null,
                    recentResults = emptyList()
                )
            }

            try {
                val inputMp4 = File(workDir, "input.mp4")
                withContext(Dispatchers.IO) {
                    appContext.contentResolver.openInputStream(uri)?.use { input ->
                        FileOutputStream(inputMp4).use { output ->
                            input.copyTo(output)
                        }
                    } ?: throw IllegalStateException(currentStrings().errLocalRead)
                }

                val presetLabel = currentStrings().presetName(snapshot.qualityPreset)
                _uiState.update {
                    it.copy(
                        statusMessage = currentStrings().statusLocalEncoding(presetLabel),
                        progress = 0f
                    )
                }

                val stamp = System.currentTimeMillis()
                val fileName = "local_xgif_$stamp.gif"
                val outGif = File(workDir, fileName)
                GifConverter.convertMp4ToGif(
                    inputFile = inputMp4,
                    outputFile = outGif,
                    preset = snapshot.qualityPreset,
                    onProgress = { p ->
                        _uiState.update { it.copy(progress = p) }
                    }
                )

                val saved = MediaSaver.saveImageOrGif(
                    context = appContext,
                    sourceFile = outGif,
                    fileName = fileName,
                    mimeType = "image/gif"
                )
                val rec = SavedRecord(
                    id = UUID.randomUUID().toString(),
                    title = currentStrings().tagLocalGif(presetLabel),
                    fileName = saved.fileName,
                    mimeType = saved.mimeType,
                    contentUri = saved.uri.toString(),
                    sizeBytes = saved.sizeBytes,
                    createdAt = System.currentTimeMillis()
                )
                val newHistory = historyStore.addRecord(rec)
                _uiState.update {
                    it.copy(
                        isBusy = false,
                        progress = 1f,
                        history = newHistory,
                        recentResults = listOf(rec),
                        statusMessage = currentStrings().statusLocalDone
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        isBusy = false,
                        progress = null,
                        statusMessage = "",
                        errorMessage = e.message ?: currentStrings().errLocalFailed
                    )
                }
            } finally {
                workDir.deleteRecursively()
            }
        }
    }

    fun deleteHistoryItem(id: String) {
        val updated = historyStore.removeRecord(id)
        _uiState.update { it.copy(history = updated) }
    }

    fun clearHistory() {
        val updated = historyStore.clearAll()
        _uiState.update { it.copy(history = updated) }
    }

    private fun guessImageExt(url: String): String {
        val lower = url.lowercase()
        return when {
            lower.contains("format=png") || lower.endsWith(".png") -> "png"
            else -> "jpg"
        }
    }
}
