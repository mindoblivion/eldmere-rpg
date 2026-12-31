package com.phatass.eldmere

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.content.Intent
import android.net.Uri
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.app.Activity
import androidx.webkit.WebViewAssetLoader
import java.io.File

class MainActivity : Activity() {

    private lateinit var webView: WebView

    // Save export/import plumbing. A plain WebView silently drops both the
    // blob download behind "Export save backup" and the file picker behind
    // "Import save backup", so the hero could never leave the device.
    // Export goes through ACTION_CREATE_DOCUMENT and import through the
    // standard file chooser: the player picks the file, no permission is
    // needed, and the game stays zero-permission and offline.
    private var pendingExportText: String? = null
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null

    inner class SaveBridge {
        @JavascriptInterface
        fun exportSave(filename: String, text: String) {
            if (text.length > 2_000_000) return
            pendingExportText = text
            val safeName = filename.replace(Regex("[^A-Za-z0-9._-]"), "_")
                .ifBlank { "eldmere-save.json" }
            val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "application/json"
                putExtra(Intent.EXTRA_TITLE, safeName)
            }
            runOnUiThread {
                try {
                    @Suppress("DEPRECATION")
                    startActivityForResult(intent, REQUEST_EXPORT_SAVE)
                } catch (_: ActivityNotFoundException) {
                    // Fire OS can ship without the Android document picker.
                    // Fall back to the share sheet so the backup can still
                    // leave the device.
                    shareSaveText(safeName, text)
                } catch (_: Throwable) {
                    pendingExportText = null
                }
            }
        }

        /** Called by the page after the player confirms "Save and exit". */
        @JavascriptInterface
        fun exitToDesktop() {
            runOnUiThread { finish() }
        }

        /** Called once when the page has rendered. The CI emulator smoke
         *  reads the marker file, so a blank WebView fails the build. Logcat
         *  is not used there: it stalls while software rendering runs. */
        @JavascriptInterface
        fun ready() {
            Log.i("Eldmere", "ELDMERE_READY")
            try {
                val dir = getExternalFilesDir(null) ?: filesDir
                File(dir, "eldmere-ready").writeText("ready")
            } catch (_: Throwable) {}
        }
    }

    /** Fire OS fallback: share the save JSON as text when no picker exists. */
    private fun shareSaveText(filename: String, text: String) {
        pendingExportText = null
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, filename)
            putExtra(Intent.EXTRA_TEXT, text)
        }
        try {
            startActivity(Intent.createChooser(send, "Export save"))
        } catch (_: Throwable) {
            // No share target either: the save stays on the device.
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }

        // Pre-create WebView cache directories to eliminate Chromium opendir / index errors on startup
        try {
            val cacheBase = File(cacheDir, "WebView/Default/HTTP Cache")
            val codeCache = File(cacheBase, "Code Cache")
            File(codeCache, "js").mkdirs()
            File(codeCache, "wasm").mkdirs()
            File(cacheBase, "index-dir").mkdirs()
            val fakeIndex = File(cacheBase, "index")
            if (!fakeIndex.exists()) {
                fakeIndex.createNewFile()
            }
        } catch (_: Throwable) {}

        webView = WebView(this)
        setContentView(webView)

        // Draw into the display cutout in landscape so CSS
        // env(safe-area-inset-*) reports the notch/gesture areas and the
        // HUD can pad around them (viewport-fit=cover is in index.html).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }

        // Configure WebView settings
        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.cacheMode = WebSettings.LOAD_NO_CACHE
        // Pinch-zoom is the game's own gesture (canvas touch-action:none
        // + two-pointer handler). WebView's built-in zoom would fight it
        // and strand the HUD off-screen, so it stays off; text scaling
        // below is the accessibility path instead.
        settings.setSupportZoom(false)
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        // Respect the system font-size accessibility setting, capped at
        // 130% so the dense HUD still fits a 360px-tall landscape screen
        // (mirrors textZoomPercent in web/src/mobile.ts).
        val fontScale = resources.configuration.fontScale
        settings.textZoom = (fontScale.coerceIn(1.0f, 1.3f) * 100).toInt()
        // The game is a full-screen canvas; long-press selection/callout
        // and overscroll glow only interrupt play.
        webView.isLongClickable = false
        webView.setOnLongClickListener { true }
        webView.overScrollMode = WebView.OVER_SCROLL_NEVER

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val url = request?.url ?: return null
                return assetLoader.shouldInterceptRequest(url)
            }

            // Offline game: only the bundled appassets origin may load.
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return true
                return !url.startsWith("https://appassets.androidplatform.net/")
            }

            override fun onReceivedError(
                view: WebView?,
                errorCode: Int,
                description: String?,
                failingUrl: String?
            ) {
                Log.e("DungeonQuest", "WebView Error ($errorCode): $description on $failingUrl")
            }
        }
        webView.addJavascriptInterface(SaveBridge(), "EldmereAndroid")
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?,
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = callback
                // ACTION_GET_CONTENT is the picker Fire OS tablets support;
                // ACTION_OPEN_DOCUMENT is the fallback on stock Android.
                val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                }
                return try {
                    @Suppress("DEPRECATION")
                    startActivityForResult(intent, REQUEST_IMPORT_SAVE)
                    true
                } catch (_: Throwable) {
                    try {
                        val fallback = Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                        @Suppress("DEPRECATION")
                        startActivityForResult(fallback, REQUEST_IMPORT_SAVE)
                        true
                    } catch (_: Throwable) {
                        fileChooserCallback = null
                        false
                    }
                }
            }
        }

        // Load local bundled assets - zero network required, 100% reliable offline
        webView.loadUrl("https://appassets.androidplatform.net/index.html")
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            REQUEST_EXPORT_SAVE -> {
                val text = pendingExportText
                pendingExportText = null
                val uri = data?.data
                if (resultCode == RESULT_OK && uri != null && text != null) {
                    try {
                        contentResolver.openOutputStream(uri)?.use { out ->
                            out.write(text.toByteArray(Charsets.UTF_8))
                        }
                    } catch (e: Throwable) {
                        Log.e("Eldmere", "Save export failed", e)
                    }
                }
            }
            REQUEST_IMPORT_SAVE -> {
                val callback = fileChooserCallback
                fileChooserCallback = null
                val uri = if (resultCode == RESULT_OK) data?.data else null
                callback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
            }
        }
    }

    override fun onPause() {
        // Let the page run its pagehide/visibility autosave, then pause.
        if (::webView.isInitialized) webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (!::webView.isInitialized) {
            finish()
            return
        }
        // The page owns Back: it closes the top dialog or panel, then shows
        // the pause card ("Leave Eldmere?"). The app closes only when the
        // page does not handle the press, for example on the title screen.
        webView.evaluateJavascript(
            "(typeof window.__eldmereBack === 'function' && window.__eldmereBack()) ? 'true' : 'false'"
        ) { handled ->
            if (handled != "true") finish()
        }
    }
}

private const val REQUEST_EXPORT_SAVE = 4101
private const val REQUEST_IMPORT_SAVE = 4102
