package com.letar.syncproof

import androidx.media3.common.C
import androidx.media3.common.Player
import com.letar.exoplayer.sync.PlaybackInterruption
import com.letar.exoplayer.sync.FrameClock
import com.letar.exoplayer.sync.SubtitleCadence

/** Проверяем независимость медиавремени от частоты выдачи кадров. */
fun checkFrameClock() {
    var pauses = 0
    val guard = PlaybackInterruption { pauses++ }
    fun interrupt(reason: Int) = guard.onPlayWhenReadyChanged(false, reason)
    interrupt(Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY)
    check(pauses == 0)
    guard.setPlaying(true)
    guard.onPlaybackSuppressionReasonChanged(Player.PLAYBACK_SUPPRESSION_REASON_TRANSIENT_AUDIO_FOCUS_LOSS)
    guard.onPlaybackSuppressionReasonChanged(Player.PLAYBACK_SUPPRESSION_REASON_NONE)
    interrupt(Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS)
    check(pauses == 1)
    guard.setPlaying(true)
    interrupt(Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY)
    interrupt(Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY)
    check(pauses == 2)
    guard.setPlaying(true)
    interrupt(Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS)
    check(pauses == 3)
    guard.setPlaying(true)
    guard.onHostPause()
    guard.onHostPause()
    guard.onHostResume()
    interrupt(Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS)
    check(pauses == 4)
    for (fps in listOf(23.976, 60.0)) {
        val limit = SubtitleCadence(longArrayOf())
        val flash = SubtitleCadence(longArrayOf(80, 120))
        var count = 0
        repeat(kotlin.math.ceil(fps).toInt()) { i ->
            val ns = (i * 1e9 / fps).toLong()
            val ms = ns / 1_000_000
            if (limit.accept(ms, ns, 15)) count++
            val show = flash.accept(ms, ns, 15)
            if (ms in 80..85 || ms in 120..135) check(show)
        }
        check(count == if (fps == 60.0) 15 else 12)
        check(limit.accept(0, 0, 15))
        check(limit.accept(1, 1, 0))
    }
    for (rate in listOf(0.5, 1.0, 2.0)) {
        val clock = FrameClock(1, streamStartUs = 1_000_000L)
        val first = 5_000_000_000L
        val second = first + (120_000_000L / rate).toLong()
        clock.offer(C.TIME_UNSET, first)
        check(clock.sample(first, 22, false).fallback)
        clock.offer(1_000_000, first)
        clock.offer(1_000_000, first)
        clock.offer(1_120_000, second)
        check(clock.sample(second - 1, 100, false).timeMs == 0L)
        check(clock.upcoming()?.timeMs == 120L)
        val shown = clock.sample(second, 99, false)
        check(shown.timeMs == 120L && !shown.fallback && shown.releaseTimeNs == second)
        clock.offer(1_160_000, second + 1)
        check(clock.sample(second + 10, 300, true).timeMs == 120L)
        check(clock.sample(second + 20, 400, true).timeMs == 120L)
        val seek = FrameClock(2, 1_000_000L)
        clock.offer(4_000_000, second + 100)
        seek.offer(1_040_000, C.TIME_UNSET)
        val afterSeek = seek.sample(second + 100, 40, true)
        check(afterSeek.generation == 2L && afterSeek.timeMs == 40L && !afterSeek.fallback)
        repeat(128) { seek.offer(1_040_000L + it * 1000, second + it) }
        check(seek.sample(second + 200, 200, false).timeMs == 167L)
    }
}
