package com.lily.privatebrowser

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.graphics.Bitmap
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebViewDatabase
import android.widget.Button
import android.widget.EditText
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.io.ByteArrayInputStream
import java.net.URLEncoder
import java.util.concurrent.atomic.AtomicInteger

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var urlBar: EditText
    private lateinit var progress: ProgressBar
    private lateinit var blockedText: TextView
    private lateinit var backBtn: Button
    private lateinit var forwardBtn: Button

    private val blockedCount = AtomicInteger(0)

    @Volatile
    private var lastBlockedUiUpdate = 0L

    private val homeUrl: String
        get() = "file:///android_asset/newtab.html"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.web_view)
        urlBar = findViewById(R.id.url_bar)
        progress = findViewById(R.id.progress)
        blockedText = findViewById(R.id.blocked_count)
        backBtn = findViewById(R.id.btn_back)
        forwardBtn = findViewById(R.id.btn_forward)

        setupWebView()
        wireUi()
        updateBlockedLabel()
        webView.loadUrl(homeUrl)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = false
        settings.cacheMode = WebSettings.LOAD_NO_CACHE
        settings.setGeolocationEnabled(false)
        settings.setSupportMultipleWindows(false)
        settings.builtInZoomControls = true
        settings.displayZoomControls = false
        settings.mediaPlaybackRequiresUserGesture = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.userAgentString = settings.userAgentString.replace("; wv", "")

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val scheme = request.url.scheme?.lowercase()
                return scheme != "http" && scheme != "https" && scheme != "file" && scheme != "about"
            }

            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val host = request.url.host ?: return null
                if (!Blocklist.isBlocked(host)) return null

                val count = blockedCount.incrementAndGet()
                val now = System.currentTimeMillis()
                if (now - lastBlockedUiUpdate > 500) {
                    lastBlockedUiUpdate = now
                    runOnUiThread {
                        blockedText.text = getString(R.string.privacy_status, count)
                    }
                }
                return WebResourceResponse(
                    "text/plain",
                    "utf-8",
                    ByteArrayInputStream(ByteArray(0))
                )
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                syncUrlBar(url)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                syncUrlBar(url)
                updateNav()
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progress.progress = newProgress
                progress.visibility =
                    if (newProgress in 1..99) View.VISIBLE else View.GONE
            }

            override fun onJsAlert(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                if (result == null) return false
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }

            override fun onJsPrompt(
                view: WebView?,
                url: String?,
                message: String?,
                defaultValue: String?,
                result: JsPromptResult?
            ): Boolean {
                if (result == null) return false
                val input = EditText(this@MainActivity).apply {
                    setText(defaultValue ?: "")
                    setSelection(text.length)
                    setSingleLine(true)
                    setPadding(48, 24, 48, 24)
                }
                AlertDialog.Builder(this@MainActivity)
                    .setTitle(message ?: getString(R.string.app_name))
                    .setView(input)
                    .setPositiveButton(android.R.string.ok) { _, _ ->
                        result.confirm(input.text.toString())
                    }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }
        }
    }

    private fun wireUi() {
        findViewById<Button>(R.id.btn_reload).setOnClickListener { webView.reload() }
        findViewById<Button>(R.id.btn_home).setOnClickListener { webView.loadUrl(homeUrl) }
        findViewById<Button>(R.id.btn_go).setOnClickListener { navigate() }

        backBtn.setOnClickListener { if (webView.canGoBack()) webView.goBack() }
        forwardBtn.setOnClickListener { if (webView.canGoForward()) webView.goForward() }

        urlBar.setOnEditorActionListener { _, actionId, event ->
            val pressedEnter =
                event != null && event.keyCode == KeyEvent.KEYCODE_ENTER &&
                    event.action == KeyEvent.ACTION_DOWN
            if (actionId == EditorInfo.IME_ACTION_GO || pressedEnter) {
                navigate()
                true
            } else {
                false
            }
        }
    }

    private fun navigate() {
        val input = urlBar.text.toString().trim()
        if (input.isEmpty()) return
        urlBar.clearFocus()
        webView.loadUrl(
            toUrl(input),
            mapOf("DNT" to "1", "Sec-GPC" to "1")
        )
    }

    private fun toUrl(input: String): String {
        if (input.startsWith("http://") || input.startsWith("https://")) return input
        val looksLikeHost =
            !input.contains(" ") &&
                (input.contains(".") || input.startsWith("localhost"))
        return if (looksLikeHost) "https://$input"
        else "https://duckduckgo.com/?q=" + URLEncoder.encode(input, "UTF-8")
    }

    private fun syncUrlBar(url: String?) {
        if (url == null) return
        if (url.startsWith("file:///android_asset/")) {
            urlBar.setText("")
        } else {
            urlBar.setText(url)
        }
        updateNav()
    }

    private fun updateNav() {
        backBtn.isEnabled = webView.canGoBack()
        forwardBtn.isEnabled = webView.canGoForward()
        backBtn.alpha = if (backBtn.isEnabled) 1f else 0.35f
        forwardBtn.alpha = if (forwardBtn.isEnabled) 1f else 0.35f
    }

    private fun updateBlockedLabel() {
        blockedText.text = getString(R.string.privacy_status, blockedCount.get())
    }

    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            clearPrivateData()
            webView.destroy()
        }
        super.onDestroy()
    }

    private fun clearPrivateData() {
        CookieManager.getInstance().removeAllCookies(null)
        WebStorage.getInstance().deleteAllData()
        WebViewDatabase.getInstance(this).clearHttpAuthUsernamePassword()
        webView.clearHistory()
        webView.clearCache(true)
        webView.clearFormData()
    }
}
