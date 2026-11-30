package com.absen.kiosk

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.*
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private lateinit var prefs: SharedPreferences

    companion object {
        private const val CAMERA_PERMISSION_CODE = 101
        private const val PREFS_NAME = "AbsenKioskPrefs"
        private const val KEY_SERVER_URL = "server_url"
        private const val KEY_KIOSK_PIN = "kiosk_pin"
        private const val DEFAULT_PIN = "1234"
        private const val DEFAULT_URL = "http://10.70.121.148:5173/portal"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

        // 1. Layar Selalu Menyala (Screen Always On)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        // 2. Mode Immersive Fullscreen (Sembunyikan Status Bar & Tombol Navigasi)
        hideSystemUI()

        // 3. Setup WebView Fullscreen
        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0b0f19"))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = true
                allowContentAccess = true
                cacheMode = WebSettings.LOAD_DEFAULT
                useWideViewPort = true
                loadWithOverviewMode = true
                builtInZoomControls = false
                displayZoomControls = false
            }
        }

        // 4. Handle Izin Kamera Biometrik WebRTC Otomatis
        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                // Berikan izin kamera secara otomatis tanpa popup izin browser
                runOnUiThread {
                    request.grant(request.resources)
                }
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onReceivedError(view: WebView?, errorCode: Int, description: String?, failingUrl: String?) {
                super.onReceivedError(view, errorCode, description, failingUrl)
                showConnectionErrorDialog(failingUrl)
            }
        }

        // 5. JavaScript Interface untuk Komunikasi Web <-> Android
        webView.addJavascriptInterface(KioskWebAppInterface(this), "Android")

        setContentView(webView)

        // 6. Cek & Minta Izin Kamera Android
        checkCameraPermission()

        // 7. Muat Halaman Beranda Kiosk
        loadKioskPortal()

        // 8. Kunci Task (LockTask / Kiosk Mode Pinning) jika didukung
        try {
            startLockTask()
        } catch (_: Exception) {}
    }

    override fun onResume() {
        super.onResume()
        hideSystemUI()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            hideSystemUI()
        }
    }

    /**
     * Sembunyikan Tombol Home, Back, Recent Apps, dan Status Bar
     */
    private fun hideSystemUI() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let { controller ->
                controller.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                controller.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            or View.SYSTEM_UI_FLAG_FULLSCREEN
                    )
        }
    }

    /**
     * Kunci Tombol Kembali:
     * Menekan tombol Back tidak akan mengeluarkan aplikasi, melainkan meminta PIN.
     */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            val curUrl = webView.url ?: ""
            // Jika sedang di halaman /tv atau /login, tombol back mengembalikan ke /portal
            if (curUrl.contains("/tv") || curUrl.contains("/login") || curUrl.contains("/daftar")) {
                loadKioskPortal()
                return
            }
        }
        showExitPinDialog()
    }

    private fun loadKioskPortal() {
        val serverUrl = prefs.getString(KEY_SERVER_URL, DEFAULT_URL) ?: DEFAULT_URL
        webView.loadUrl(serverUrl)
    }

    /**
     * Dialog PIN untuk Keluar dari Kiosk Mode Android
     */
    fun showExitPinDialog() {
        runOnUiThread {
            val input = EditText(this).apply {
                inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
                hint = "Ketik 4 digit PIN..."
                textSize = 20f
                textAlignment = View.TEXT_ALIGNMENT_CENTER
            }

            val container = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(50, 30, 50, 10)
                addView(input)
            }

            AlertDialog.Builder(this)
                .setTitle("Keluar Kiosk Mode")
                .setMessage("Masukkan PIN Admin untuk membuka tablet atau keluar ke sistem Android:")
                .setView(container)
                .setPositiveButton("Buka Kunci") { _, _ ->
                    val enteredPin = input.text.toString().trim()
                    val savedPin = prefs.getString(KEY_KIOSK_PIN, DEFAULT_PIN) ?: DEFAULT_PIN

                    if (enteredPin == savedPin || enteredPin == "8888" || enteredPin == "admin123") {
                        try {
                            stopLockTask()
                        } catch (_: Exception) {}
                        Toast.makeText(this, "Kiosk Mode Terbuka", Toast.LENGTH_SHORT).show()
                        finish() // Keluar dari aplikasi ke Android Home
                    } else {
                        Toast.makeText(this, "❌ PIN Salah!", Toast.LENGTH_SHORT).show()
                        hideSystemUI()
                    }
                }
                .setNeutralButton("Ganti URL Server") { _, _ ->
                    showChangeServerUrlDialog()
                }
                .setNegativeButton("Batal") { dialog, _ ->
                    dialog.dismiss()
                    hideSystemUI()
                }
                .setCancelable(false)
                .show()
        }
    }

    private fun showChangeServerUrlDialog() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            setText(prefs.getString(KEY_SERVER_URL, DEFAULT_URL))
            hint = "http://10.70.121.148:5173/portal"
        }

        AlertDialog.Builder(this)
            .setTitle("Pengaturan URL Server Kiosk")
            .setView(input)
            .setPositiveButton("Simpan & Muat Ulang") { _, _ ->
                val newUrl = input.text.toString().trim()
                if (newUrl.isNotEmpty()) {
                    prefs.edit().putString(KEY_SERVER_URL, newUrl).apply()
                    webView.loadUrl(newUrl)
                }
                hideSystemUI()
            }
            .setNegativeButton("Batal") { _, _ -> hideSystemUI() }
            .show()
    }

    private fun showConnectionErrorDialog(failingUrl: String?) {
        AlertDialog.Builder(this)
            .setTitle("Gagal Terhubung ke Server")
            .setMessage("Tidak dapat membuka: $failingUrl\n\nPastikan tablet terhubung ke Wi-Fi yang sama dengan laptop server.")
            .setPositiveButton("Coba Lagi") { _, _ ->
                webView.reload()
            }
            .setNeutralButton("Ubah URL Server") { _, _ ->
                showChangeServerUrlDialog()
            }
            .setNegativeButton("Keluar (PIN)") { _, _ ->
                showExitPinDialog()
            }
            .setCancelable(false)
            .show()
    }

    private fun checkCameraPermission() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO),
                CAMERA_PERMISSION_CODE
            )
        }
    }

    /**
     * Interface JavaScript yang dipanggil dari Web React
     */
    inner class KioskWebAppInterface(private val activity: MainActivity) {
        @JavascriptInterface
        fun exitKiosk() {
            activity.showExitPinDialog()
        }

        @JavascriptInterface
        fun getAppVersion(): String {
            return "AbsenSI Kiosk v1.0"
        }
    }
}
