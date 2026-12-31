package com.helloworld

import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.MediaRecorder
import android.os.*
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import androidx.core.app.NotificationCompat
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import java.io.File
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.*
import org.json.JSONObject

class SOSVoiceTriggerService : Service(), RecognitionListener {

    private var speechRecognizer: SpeechRecognizer? = null
    private var recognizerIntent: Intent? = null
    private var isListening = false
    private var handler: Handler? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var mediaRecorder: MediaRecorder? = null
    private var audioFile: File? = null

    companion object {
        private const val TAG = "SOSVoiceTriggerService"
        private const val CHANNEL_ID = "SOSVoiceTriggerChannel"
        private const val NOTIFICATION_ID = 911
        var isServiceRunning = false
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "onCreate service")
        isServiceRunning = true
        handler = Handler(Looper.getMainLooper())

        // Acquire WakeLock to keep CPU running
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "BharatAgni::SOSVoiceWakeLock")
        wakeLock?.acquire(10*60*1000L /*10 minutes fallback*/)

        createNotificationChannel()
        val notification = createNotification()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                )
            } else {
                startForeground(NOTIFICATION_ID, notification)
            }
        } catch (e: Exception) {
            Log.e(TAG, "startForeground failed", e)
            stopSelf()
            return
        }

        initializeSpeechRecognizer()
        startListening()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val serviceChannel = NotificationChannel(
                CHANNEL_ID,
                "BharatAgni Emergency Voice Guard",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(serviceChannel)
        }
    }

    private fun createNotification(): Notification {
        val notificationIntent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, notificationIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("BharatAgni Emergency Guard Active")
            .setContentText("Listening in background for 'help help'")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build()
    }

    private fun initializeSpeechRecognizer() {
        handler?.post {
            try {
                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this)
                speechRecognizer?.setRecognitionListener(this)

                recognizerIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                }
            } catch (e: Exception) {
                Log.e(TAG, "SpeechRecognizer Init Failed", e)
            }
        }
    }

    private fun startListening() {
        handler?.post {
            try {
                if (speechRecognizer != null && recognizerIntent != null) {
                    speechRecognizer?.startListening(recognizerIntent)
                    isListening = true
                    Log.d(TAG, "Started speech recognition listening")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error starting listener", e)
            }
        }
    }

    private fun stopListening() {
        handler?.post {
            try {
                speechRecognizer?.stopListening()
                isListening = false
            } catch (e: Exception) {
                Log.e(TAG, "Error stopping listener", e)
            }
        }
    }

    private fun restartListeningLater() {
        if (!isServiceRunning) return
        handler?.postDelayed({
            if (isServiceRunning && !isListening) {
                startListening()
            }
        }, 1000)
    }

    // --- RecognitionListener Interface ---

    override fun onReadyForSpeech(params: Bundle?) {
        Log.d(TAG, "onReadyForSpeech")
    }

    override fun onBeginningOfSpeech() {
        Log.d(TAG, "onBeginningOfSpeech")
    }

    override fun onRmsChanged(rmsdB: Float) {}

    override fun onBufferReceived(buffer: ByteArray?) {}

    override fun onEndOfSpeech() {
        Log.d(TAG, "onEndOfSpeech")
        isListening = false
        restartListeningLater()
    }

    override fun onError(error: Int) {
        Log.e(TAG, "Speech recognition error: $error")
        isListening = false
        // Restart speech recognition on timeout or error
        restartListeningLater()
    }

    override fun onResults(results: Bundle?) {
        isListening = false
        val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
        if (matches != null) {
            for (match in matches) {
                Log.d(TAG, "Speech Result: $match")
                if (match.toLowerCase(Locale.ROOT).contains("help")) {
                    triggerEmergencyAlert()
                    break
                }
            }
        }
        restartListeningLater()
    }

    override fun onPartialResults(partialResults: Bundle?) {
        val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
        if (matches != null) {
            for (match in matches) {
                Log.d(TAG, "Speech Partial Result: $match")
                if (match.toLowerCase(Locale.ROOT).contains("help")) {
                    triggerEmergencyAlert()
                    break
                }
            }
        }
    }

    override fun onEvent(eventType: Int, params: Bundle?) {}

    // --- Trigger SOS Logic ---

    private fun triggerEmergencyAlert() {
        Log.d(TAG, "SOS VOICE TRIGGER ACTIVATED!!!")
        
        // Vibrate safely across Android 6–16
        try {
            val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vm?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
            if (vibrator != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(100, 200, 100, 200, 100, 400), -1))
                } else {
                    @Suppress("DEPRECATION")
                    vibrator.vibrate(longArrayOf(100, 200, 100, 200, 100, 400), -1)
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Vibration error", e)
        }

        // Trigger notification
        showTriggeredNotification()

        // Capture ambient sound snippet
        captureAudioSnippet()

        // Get location and post SOS
        getGPSLocationAndPostSOS()
    }

    private fun showTriggeredNotification() {
        val intent = Intent(this, MainActivity::class.java).apply {
            putExtra("trigger_sos_direct", true)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 1, intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("🚨 EMERGENCY ACTIVATED")
            .setContentText("Voice command 'help help' detected. Notifying responders...")
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(Notification.DEFAULT_ALL)
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        notificationManager.notify(912, notification)
    }

    private fun captureAudioSnippet() {
        try {
            audioFile = File(cacheDir, "sos_voice_snippet.mp4")
            if (audioFile?.exists() == true) {
                audioFile?.delete()
            }

            mediaRecorder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                MediaRecorder(this)
            } else {
                @Suppress("DEPRECATION")
                MediaRecorder()
            }

            mediaRecorder?.setAudioSource(MediaRecorder.AudioSource.MIC)
            mediaRecorder?.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            mediaRecorder?.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            mediaRecorder?.setOutputFile(audioFile?.absolutePath)

            mediaRecorder?.prepare()
            mediaRecorder?.start()

            Log.d(TAG, "Audio snippet recording started: ${audioFile?.absolutePath}")

            // Stop recording after 5 seconds
            handler?.postDelayed({
                try {
                    mediaRecorder?.stop()
                    mediaRecorder?.release()
                    mediaRecorder = null
                    Log.d(TAG, "Audio snippet recording stopped")
                } catch (e: Exception) {
                    Log.e(TAG, "Failed stopping recorder", e)
                }
            }, 5000)

        } catch (e: Exception) {
            Log.e(TAG, "Audio snippet capture error", e)
        }
    }

    private fun getGPSLocationAndPostSOS() {
        try {
            val locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
            val locationListener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    locationManager.removeUpdates(this)
                    postSOSToSupabase(location.latitude, location.longitude)
                }
                override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) {}
            }

            // Request update from GPS or Network
            if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 0L, 0f, locationListener)
            } else {
                locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0L, 0f, locationListener)
            }

            // Fallback immediately to last known location if available to avoid waiting
            val lastKnownGps = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER)
            val lastKnownNet = locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER)
            val bestLocation = lastKnownGps ?: lastKnownNet
            if (bestLocation != null) {
                postSOSToSupabase(bestLocation.latitude, bestLocation.longitude)
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "Location permission missing", e)
        } catch (e: Exception) {
            Log.e(TAG, "Location error", e)
        }
    }

    private fun postSOSToSupabase(lat: Double, lng: Double) {
        Thread {
            try {
                // Post to Supabase REST API directly
                val supabaseUrl = "https://sstkhglvwhcioryyyxnx.supabase.co/rest/v1/services"
                val anonKey = "sb_publishable_fFRKDi9cTLaTscbrmZbWcA_piTx0HAd"

                val url = URL(supabaseUrl)
                val conn = url.openConnection() as HttpURLConnection
                conn.requestMethod = "POST"
                conn.setRequestProperty("Content-Type", "application/json")
                conn.setRequestProperty("apikey", anonKey)
                conn.setRequestProperty("Authorization", "Bearer $anonKey")
                conn.setRequestProperty("Prefer", "return=representation")
                conn.doOutput = true

                val payload = JSONObject().apply {
                    put("service_type", "sos")
                    put("status", "requested")
                    put("latitude", lat)
                    put("longitude", lng)
                    put("customer_profile", JSONObject().apply {
                        put("name", "Voice Trigger SOS")
                        put("triggered_by", "voice")
                    })
                }

                val writer = OutputStreamWriter(conn.outputStream)
                writer.write(payload.toString())
                writer.flush()
                writer.close()

                val responseCode = conn.responseCode
                Log.d(TAG, "Supabase HTTP post response: $responseCode")
                conn.disconnect()

                // Launch the app screen if possible
                val startAppIntent = Intent(this, MainActivity::class.java).apply {
                    putExtra("trigger_sos_direct", true)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
                startActivity(startAppIntent)

            } catch (e: Exception) {
                Log.e(TAG, "Post SOS failed", e)
            }
        }.start()
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "onDestroy service")
        isServiceRunning = false
        isListening = false
        try {
            speechRecognizer?.destroy()
        } catch (e: Exception) {
            Log.e(TAG, "SpeechRecognizer destroy failed", e)
        }
        wakeLock?.release()
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }
}
