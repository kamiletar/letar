package com.letar.exoplayer.sync

import androidx.media3.common.C

/** Время текста задаёт PTS. Время выдачи кадра сопоставляется только с System.nanoTime(). */
data class SubtitleFrame(
    val generation: Long,
    val timeMs: Long,
    val releaseTimeNs: Long,
    val fallback: Boolean
)

/** Одно поколение источника. Старый обработчик никогда не пишет в очередь нового. */
class FrameClock(val generation: Long, private val streamStartUs: Long = 0L) {
    private val pending = ArrayDeque<SubtitleFrame>(8)
    private var current: SubtitleFrame? = null
    private var lastPts = C.TIME_UNSET

    /** Поток воспроизведения. Ни растеризации, ни переходов через мост React Native. */
    @Synchronized
    fun offer(ptsUs: Long, releaseTimeNs: Long) {
        if (ptsUs == C.TIME_UNSET || ptsUs == lastPts) return
        lastPts = ptsUs
        if (pending.size == 8) pending.removeFirst()
        val timeMs = (ptsUs - streamStartUs).coerceAtLeast(0L) / 1000L
        pending.addLast(SubtitleFrame(generation, timeMs, releaseTimeNs, false))
    }

    /** Подготовка не продвигает часы и не меняет видимый кадр. */
    @Synchronized
    fun upcoming(): SubtitleFrame? = pending.firstOrNull()

    /** Поток интерфейса. Пропущенные кадры не отрисовываем задним числом. */
    @Synchronized
    fun sample(nowNs: Long, positionMs: Long, paused: Boolean): SubtitleFrame {
        val previous = current
        if (paused && previous != null && !previous.fallback) return previous
        while (pending.isNotEmpty()) {
            val next = pending.first()
            if (next.releaseTimeNs != C.TIME_UNSET && next.releaseTimeNs > nowNs) break
            current = pending.removeFirst()
        }
        val visible = current
        if (visible != null && (!visible.fallback || paused)) return visible
        return SubtitleFrame(generation, positionMs.coerceAtLeast(0L), C.TIME_UNSET, true)
            .also { current = it }
    }
}

/** Ограничиваем частоту выдачи, сохраняя исходные PTS и обе границы реплик. */
class SubtitleCadence(private val boundaries: LongArray) {
    private var lastMs = -1L
    private var regularNs = 0L
    private var previousLimit = -1

    fun accept(ms: Long, ns: Long, limit: Int): Boolean {
        val previous = lastMs
        lastMs = ms
        if (previous < 0 || ms < previous || previousLimit != limit || limit <= 0 ||
            ns < regularNs || ns - regularNs >= 1_000_000_000L / limit) {
            previousLimit = limit
            regularNs = ns
            return true
        }
        val index = boundaries.binarySearch(ms)
        return index >= 0 || (index < -1 && boundaries[-index - 2] > previous)
    }
}
