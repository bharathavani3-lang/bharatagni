package com.helloworld

import android.content.Intent
import android.util.Log
import android.os.Build
import com.facebook.react.bridge.*

class SOSVoiceTriggerModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "SOSVoiceTrigger"
    }

    @ReactMethod
    fun startListening(promise: Promise) {
        try {
            val intent = Intent(reactContext, SOSVoiceTriggerService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                reactContext.startForegroundService(intent)
            } else {
                reactContext.startService(intent)
            }
            Log.d("SOSVoiceTriggerModule", "Foreground Service started from React Native")
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e("SOSVoiceTriggerModule", "Failed to start service", e)
            promise.reject("START_SERVICE_FAILED", e.message)
        }
    }

    @ReactMethod
    fun stopListening(promise: Promise) {
        try {
            val intent = Intent(reactContext, SOSVoiceTriggerService::class.java)
            reactContext.stopService(intent)
            Log.d("SOSVoiceTriggerModule", "Foreground Service stopped from React Native")
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e("SOSVoiceTriggerModule", "Failed to stop service", e)
            promise.reject("STOP_SERVICE_FAILED", e.message)
        }
    }

    @ReactMethod
    fun isServiceRunning(promise: Promise) {
        promise.resolve(SOSVoiceTriggerService.isServiceRunning)
    }
}
