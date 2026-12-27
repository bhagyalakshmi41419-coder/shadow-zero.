# NexGPT Android Companion

Android companion for the NexGPT Connect web workspace.

## Pairing
1. Install and open the Android companion.
2. Tap **Pair with NexGPT Web** and allow camera access only if you want to scan the pairing QR.
3. On your computer, open https://nexgpt.pages.dev/connect.html and choose **I'm on the other device**.
4. On Android choose **I'm on my phone**, scan the computer's QR, then show the answer QR back to the computer.
5. Enable only the permissions you want and keep both screens open during the session.

The pairing exchange uses WebRTC with DTLS-encrypted data channels and a manual one-time QR exchange. The current STUN-only setup may not connect on every network.

## Supported scope in this build
- Open the NexGPT Connect pairing page inside the Android app.
- Scan the pairing QR using the Android camera permission.
- Receive an explicit request from the paired computer to open WhatsApp.
- Approve or reject that request on the phone before Android launches WhatsApp.
- Existing user-triggered contact and photo pickers remain available.

## Important limits
This is not unrestricted remote phone control. It does not read WhatsApp messages, silently access contacts/photos, record audio in the background, bypass Android permission prompts, or control apps without user approval. The app launch request is available only while the paired session is active and the **Allow app launch requests** permission is enabled.

## Build
The GitHub Actions workflow builds a debug APK. Download the artifact from the successful workflow run after the build completes. This source repository is not itself an installed app.
