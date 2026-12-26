package com.xgif.downloader.media

import com.arthenica.ffmpegkit.FFmpegKit
import com.arthenica.ffmpegkit.FFprobeKit
import com.arthenica.ffmpegkit.ReturnCode
import com.xgif.downloader.model.GifQualityPreset
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

object GifConverter {

    /**
     * Converts an MP4 video to a high-quality looping GIF using FFmpeg's
     * palettegen + paletteuse complex filtergraph.
     */
    suspend fun convertMp4ToGif(
        inputFile: File,
        outputFile: File,
        preset: GifQualityPreset,
        maxDurationSec: Int? = null,
        onProgress: (Float) -> Unit
    ): File = withContext(Dispatchers.IO) {
        val durationMs = probeDurationMs(inputFile.absolutePath)
        val effectiveDurationMs = if (maxDurationSec != null && durationMs > 0) {
            minOf(durationMs, maxDurationSec * 1000.0)
        } else {
            durationMs
        }

        val scalePart = if (preset.maxWidth > 0) {
            "scale='min(${preset.maxWidth},iw)':-1:flags=lanczos,"
        } else {
            ""
        }

        val filterGraph = buildString {
            append("fps=${preset.fps},")
            append(scalePart)
            append("split[s0][s1];")
            append("[s0]palettegen=max_colors=256:stats_mode=diff[p];")
            append("[s1][p]paletteuse=dither=bayer:bayer_scale=${preset.bayerScale}:diff_mode=rectangle")
        }

        val args = mutableListOf(
            "-y",
            "-i", inputFile.absolutePath
        )
        if (maxDurationSec != null && maxDurationSec > 0) {
            args += listOf("-t", maxDurationSec.toString())
        }
        args += listOf(
            "-vf", filterGraph,
            "-loop", "0",
            outputFile.absolutePath
        )

        suspendCancellableCoroutine { cont ->
            val session = FFmpegKit.executeWithArgumentsAsync(
                args.toTypedArray(),
                { completedSession ->
                    val rc = completedSession.returnCode
                    when {
                        ReturnCode.isSuccess(rc) && outputFile.exists() && outputFile.length() > 0L -> {
                            onProgress(1f)
                            if (cont.isActive) cont.resume(outputFile)
                        }
                        ReturnCode.isCancel(rc) -> {
                            if (cont.isActive) cont.cancel()
                        }
                        else -> {
                            val logs = completedSession.allLogsAsString?.takeLast(600).orEmpty()
                            if (cont.isActive) {
                                cont.resumeWithException(
                                    IOException("FFmpeg 转码失败 (code=$rc)：$logs")
                                )
                            }
                        }
                    }
                },
                { /* log callback */ },
                { statistics ->
                    if (effectiveDurationMs > 0) {
                        val timeMs = statistics.time
                        if (timeMs > 0) {
                            val ratio = (timeMs / effectiveDurationMs).toFloat().coerceIn(0f, 0.99f)
                            onProgress(ratio)
                        }
                    }
                }
            )

            cont.invokeOnCancellation {
                session.cancel()
            }
        }
    }

    private fun probeDurationMs(path: String): Double {
        return try {
            val info = FFprobeKit.getMediaInformation(path)
            val sec = info?.mediaInformation?.duration?.toDoubleOrNull() ?: 0.0
            sec * 1000.0
        } catch (_: Exception) {
            0.0
        }
    }
}
