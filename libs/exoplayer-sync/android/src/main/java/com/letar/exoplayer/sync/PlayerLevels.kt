package com.letar.exoplayer.sync

import android.media.AudioManager
import android.provider.Settings
import com.facebook.react.bridge.*
import kotlin.math.roundToInt

/** Яркость меняем только у окна. Громкость относится к текущему медиавыходу. */
internal class PlayerLevels(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "AnimatronaLevels"
    private val audio = context.getSystemService(AudioManager::class.java)
    private val music = AudioManager.STREAM_MUSIC

    @ReactMethod
    fun read(promise: Promise) {
        context.runOnUiQueueThread {
            try {
                val window = context.currentActivity?.window
                val brightness = window?.attributes?.screenBrightness?.takeIf { it >= 0 }?.toDouble()
                    ?: (Settings.System.getInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS, 128) / 255.0)
                val manager = requireNotNull(audio)
                val max = manager.getStreamMaxVolume(music).coerceAtLeast(1)
                promise.resolve(Arguments.createMap().apply {
                    putDouble("brightness", brightness.coerceIn(0.01, 1.0))
                    putDouble("volume", manager.getStreamVolume(music).toDouble() / max)
                })
            } catch (e: Exception) { promise.reject("levels", e) }
        }
    }

    @ReactMethod
    fun brightness(level: Double) {
        context.runOnUiQueueThread {
            val window = context.currentActivity?.window ?: return@runOnUiQueueThread
            window.attributes = window.attributes.apply {
                screenBrightness = if (level < 0) -1f else level.toFloat().coerceIn(0.01f, 1f)
            }
        }
    }

    @ReactMethod
    fun volume(level: Double) {
        val manager = audio ?: return
        try {
            val index = (manager.getStreamMaxVolume(music) * level.coerceIn(0.0, 1.0)).roundToInt()
            if (!manager.isVolumeFixed && manager.getStreamVolume(music) != index) {
                manager.setStreamVolume(music, index, 0)
            }
        } catch (_: SecurityException) {
            // На управляемых устройствах изменение громкости может быть запрещено.
        }
    }
}
