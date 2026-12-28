package com.letar.exoplayer.sync

import android.widget.FrameLayout
import androidx.media3.extractor.text.Subtitle
import androidx.media3.extractor.text.SubtitleParser
import androidx.media3.extractor.text.subrip.SubripParser
import androidx.media3.extractor.text.webvtt.WebvttParser
import androidx.media3.ui.SubtitleView

/** Парсеры Media3 получают только прочитанные байты, без URL и доступа к сети. */
class TimedText(format: String, content: String) {
    internal val subtitle: Subtitle

    init {
        val parser: SubtitleParser = when (format) {
            "vtt" -> WebvttParser()
            "srt" -> SubripParser()
            else -> error("Неизвестный формат")
        }
        val bytes = content.removePrefix("\uFEFF").toByteArray()
        subtitle = parser.parseToLegacySubtitle(bytes, 0, bytes.size)
        require(subtitle.eventTimeCount > 0)
    }

    fun lines(timeMs: Long) = subtitle.getCues(timeMs * 1000).mapNotNull { it.text?.toString() }
}

/** Используем часы видео и обновляем представление только на границах реплик. */
class TimedTextOverlay(private val video: SyncVideoView, host: FrameLayout) : Runnable {
    private val layer = SubtitleView(host.context)
    private var current: TimedText? = null
    private var nextEvent = Int.MIN_VALUE

    init {
        host.addView(layer, FrameLayout.LayoutParams(-1, -1))
    }

    fun show(track: TimedText?) {
        layer.removeCallbacks(this)
        current = track
        nextEvent = Int.MIN_VALUE
        layer.setCues(emptyList())
        if (track != null) run()
    }

    override fun run() {
        val text = current?.subtitle ?: return
        val frame = video.subtitleFrame()
        if (frame != null) {
            val us = frame.timeMs * 1000
            val index = text.getNextEventTimeIndex(us)
            if (index != nextEvent) {
                nextEvent = index
                layer.setCues(text.getCues(us))
            }
        }
        layer.postOnAnimation(this)
    }
}
