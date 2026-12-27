package ai.nexgpt.companion

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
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
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {
    private val status = mutableStateOf("Not paired — pairing will be added in a later build.")

    private val requestMic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        status.value = if (granted) "Microphone permission granted. Voice commands are not enabled yet."
        else "Microphone permission denied. Other features remain available."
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
                Surface(modifier = Modifier.fillMaxSize()) {
                    Column(modifier = Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Text("NexGPT Connect", style = MaterialTheme.typography.headlineMedium)
                        Text("Your Android companion — you approve every access.")
                        Card(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Connection status", style = MaterialTheme.typography.titleMedium)
                                Text(status.value)
                            }
                        }
                        Button(onClick = { openWhatsApp() }, modifier = Modifier.fillMaxWidth()) { Text("Open WhatsApp") }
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
                        Text("Privacy: this prototype does not read WhatsApp messages, continuously record audio, or control the phone in the background.", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }

    private fun openWhatsApp() {
        val launch = packageManager.getLaunchIntentForPackage("com.whatsapp")
        if (launch != null) {
            startActivity(launch)
            status.value = "WhatsApp opened by your request."
        } else status.value = "WhatsApp is not installed or unavailable on this device."
    }
}
