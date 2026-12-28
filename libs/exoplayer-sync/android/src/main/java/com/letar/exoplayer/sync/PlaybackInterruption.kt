package com.letar.exoplayer.sync

import androidx.media3.common.Player
import com.facebook.react.bridge.LifecycleEventListener

/** Только явное нажатие «Смотреть» разрешает запуск после прерывания. */
class PlaybackInterruption(private val pause: () -> Unit) : Player.Listener, LifecycleEventListener {
    private var requested = false

    fun setPlaying(value: Boolean) {
        requested = value
    }

    // В фоне React может отложить применение paused до возвращения на экран.
    override fun onHostPause() = interrupt()
    override fun onHostResume() = Unit
    override fun onHostDestroy() = Unit

    private fun interrupt() {
        if (!requested) return
        requested = false
        pause()
    }

    override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
        if (!playWhenReady && (reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS ||
                reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY)) interrupt()
    }

    override fun onPlaybackSuppressionReasonChanged(playbackSuppressionReason: Int) {
        if (playbackSuppressionReason == Player.PLAYBACK_SUPPRESSION_REASON_TRANSIENT_AUDIO_FOCUS_LOSS) interrupt()
    }
}
