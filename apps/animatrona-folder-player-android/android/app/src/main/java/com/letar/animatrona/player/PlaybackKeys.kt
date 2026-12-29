package com.letar.animatrona.player

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** Устанавливаем обработчик только пока показан замок плеера. */
class PlaybackKeys(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "PlaybackKeys"

    @ReactMethod
    fun enable(enabled: Boolean) {
        context.runOnUiQueueThread {
            val activity = context.currentActivity as? MainActivity ?: return@runOnUiQueueThread
            activity.volumeKey = if (enabled) ::send else null
        }
    }

    private fun send(up: Boolean, at: Long) {
        context.emitDeviceEvent("PlayerVolumeKey", Arguments.createMap().apply {
            putBoolean("up", up)
            putDouble("at", at.toDouble())
        })
    }

    override fun invalidate() {
        enable(false)
        super.invalidate()
    }
}
