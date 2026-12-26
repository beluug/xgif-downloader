package com.xgif.downloader

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.content.ContextCompat
import com.xgif.downloader.i18n.stringsFor
import com.xgif.downloader.model.DownloadMode
import com.xgif.downloader.model.SavedRecord
import com.xgif.downloader.ui.MainScreen
import com.xgif.downloader.ui.MainViewModel
import com.xgif.downloader.ui.theme.XGifTheme

class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    private val pickVideoLauncher = registerForActivityResult(
        ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            viewModel.convertLocalVideo(uri)
        }
    }

    private val legacyPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (!granted) {
            Toast.makeText(
                this,
                stringsFor(viewModel.uiState.value.language).toastNeedStorage,
                Toast.LENGTH_SHORT
            ).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.WRITE_EXTERNAL_STORAGE
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                legacyPermissionLauncher.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE)
            }
        }

        handleShareIntent(intent)

        setContent {
            XGifTheme {
                val state by viewModel.uiState.collectAsState()
                MainScreen(
                    state = state,
                    onToggleLanguage = viewModel::toggleLanguage,
                    onUrlChange = viewModel::onUrlChange,
                    onScopeChange = viewModel::onScopeChange,
                    onShareDefaultModeChange = viewModel::onShareDefaultModeChange,
                    onKeepOriginalMp4Change = viewModel::onKeepOriginalMp4Change,
                    onQualityPresetChange = viewModel::onQualityPresetChange,
                    onDownloadGif = { viewModel.startDownload(DownloadMode.GIF) },
                    onDownloadVideoOnly = { viewModel.startDownload(DownloadMode.VIDEO_ONLY) },
                    onCancelTask = viewModel::cancelCurrentTask,
                    onPickLocalVideo = { pickVideoLauncher.launch("video/*") },
                    onShareRecord = ::shareRecord,
                    onOpenRecord = ::openRecord,
                    onDeleteHistory = viewModel::deleteHistoryItem,
                    onClearHistory = viewModel::clearHistory
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleShareIntent(intent)
    }

    private fun handleShareIntent(intent: Intent?) {
        if (intent?.action == Intent.ACTION_SEND && intent.type == "text/plain") {
            val sharedText = intent.getStringExtra(Intent.EXTRA_TEXT)
            if (!sharedText.isNullOrBlank()) {
                viewModel.handleIncomingShareText(sharedText)
            }
        }
    }

    private fun shareRecord(record: SavedRecord) {
        val s = stringsFor(viewModel.uiState.value.language)
        try {
            val uri = Uri.parse(record.contentUri)
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = record.mimeType
                putExtra(Intent.EXTRA_STREAM, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(Intent.createChooser(shareIntent, s.shareChooserTitle(record.fileName)))
        } catch (e: Exception) {
            Toast.makeText(this, s.toastShareFailed, Toast.LENGTH_SHORT).show()
        }
    }

    private fun openRecord(record: SavedRecord) {
        val s = stringsFor(viewModel.uiState.value.language)
        try {
            val uri = Uri.parse(record.contentUri)
            val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, record.mimeType)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(viewIntent)
        } catch (e: Exception) {
            Toast.makeText(this, s.toastOpenFailed, Toast.LENGTH_SHORT).show()
        }
    }
}
