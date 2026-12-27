package ai.nexgpt.companion

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {
    private val status = mutableStateOf("Not paired — open Pair with NexGPT Web to begin.")
    private val showPairing = mutableStateOf(false)

    private val requestMic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        status.value = if (granted) "Microphone permission granted. Voice commands are not enabled yet."
        else "Microphone permission denied. Other features remain available."
    }

    private val requestCamera = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            status.value = "Camera permission granted for QR scanning."
            showPairing.value = true
        } else {
            status.value = "Camera permission denied. You can still pair manually in a browser."
        }
    }

    private val pickPhoto = registerForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri: Uri? ->
        status.value = if (uri != null) "A photo was selected for this session." else "No photo selected."
    }

    private val pickContact = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        status.value = if (result.resultCode == RESULT_OK && result.data?.data != null) "A contact was selected using Android's picker." else "No contact selected."
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                BackHandler(enabled = showPairing.value) { showPairing.value = false }
                Surface(modifier = Modifier.fillMaxSize()) {
                    if (showPairing.value) {
                        AndroidView(
                            modifier = Modifier.fillMaxSize(),
                            factory = { context ->
                                WebView(context).apply {
                                    settings.javaScriptEnabled = true
                                    settings.domStorageEnabled = true
                                    settings.mediaPlaybackRequiresUserGesture = true
                                    addJavascriptInterface(NexGPTBridge(), "NexGPTAndroid")
                                    webViewClient = object : WebViewClient() {
                                        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                                            return request.url.host != "nexgpt.pages.dev"
                                        }
                                    }
                                    webChromeClient = object : WebChromeClient() {
                                        override fun onPermissionRequest(request: PermissionRequest) {
                                            val trustedOrigin = request.origin.host == "nexgpt.pages.dev"
                                            val videoOnly = request.resources.isNotEmpty() &&
                                                request.resources.all { it == PermissionRequest.RESOURCE_VIDEO_CAPTURE }
                                            val cameraGranted = ContextCompat.checkSelfPermission(
                                                this@MainActivity, Manifest.permission.CAMERA
                                            ) == PackageManager.PERMISSION_GRANTED
                                            if (trustedOrigin && videoOnly && cameraGranted) {
                                                request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                                            } else {
                                                request.deny()
                                            }
                                        }
                                    }
                                    loadUrl("https://nexgpt.pages.dev/connect.html")
                                }
                            }
                        )
                    } else {
                        Column(
                            modifier = Modifier.fillMaxSize().padding(20.dp),
                            verticalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Text("NexGPT Connect", style = MaterialTheme.typography.headlineMedium)
                            Text("Your Android companion — you approve every access.")
                            Card(Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text("Connection status", style = MaterialTheme.typography.titleMedium)
                                    Text(status.value)
                                }
                            }
                            Button(onClick = {
                                val granted = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                                if (granted) showPairing.value = true else requestCamera.launch(Manifest.permission.CAMERA)
                            }, modifier = Modifier.fillMaxWidth()) { Text("Pair with NexGPT Web") }
                            OutlinedButton(onClick = { openWhatsApp() }, modifier = Modifier.fillMaxWidth()) { Text("Open WhatsApp") }
                            OutlinedButton(onClick = {
                                val intent = Intent(Intent.ACTION_PICK).apply { type = "vnd.android.cursor.dir/contact" }
                                pickContact.launch(intent)
                            }, modifier = Modifier.fillMaxWidth()) { Text("Choose a contact") }
                            OutlinedButton(onClick = {
                                pickPhoto.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                            }, modifier = Modifier.fillMaxWidth()) { Text("Choose a photo") }
                            OutlinedButton(onClick = {
                                val granted = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                                if (granted) status.value = "Microphone permission is already granted. Voice commands are not enabled yet."
                                else requestMic.launch(Manifest.permission.RECORD_AUDIO)
                            }, modifier = Modifier.fillMaxWidth()) { Text("Grant microphone permission") }
                            Text("Pairing uses an encrypted WebRTC data channel. Remote actions are limited and require your approval. This app does not read WhatsApp messages or run hidden background controls.", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
    }

    private inner class NexGPTBridge {
        @JavascriptInterface
        fun openWhatsApp(): String {
            runOnUiThread { confirmOpenWhatsApp() }
            return "Android confirmation requested."
        }
    }

    private fun confirmOpenWhatsApp() {
        val launch = packageManager.getLaunchIntentForPackage("com.whatsapp")
        if (launch == null) {
            status.value = "WhatsApp is not installed or unavailable on this device."
            return
        }
        android.app.AlertDialog.Builder(this)
            .setTitle("Open WhatsApp?")
            .setMessage("A paired NexGPT device requested this. Open WhatsApp now?")
            .setNegativeButton("Cancel") { dialog, _ ->
                dialog.dismiss()
                status.value = "WhatsApp request declined."
            }
            .setPositiveButton("Open") { _, _ ->
                startActivity(launch)
                status.value = "WhatsApp opened after your confirmation."
            }
            .show()
    }

    private fun openWhatsApp() {
        val launch = packageManager.getLaunchIntentForPackage("com.whatsapp")
        if (launch != null) {
            startActivity(launch)
            status.value = "WhatsApp opened by your request."
        } else status.value = "WhatsApp is not installed or unavailable on this device."
    }
}
