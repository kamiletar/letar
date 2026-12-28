package com.letar.animatrona.player

import android.graphics.Bitmap
import android.net.Uri
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import com.letar.exoplayer.ass.AssSubtitleDecoder
import com.letar.exoplayer.sync.SubtitleLayer
import com.letar.exoplayer.sync.SubtitleCadence
import com.letar.exoplayer.sync.SubtitleFrame
import com.letar.exoplayer.sync.SyncVideoView
import com.letar.exoplayer.sync.TimedText
import com.letar.exoplayer.sync.TimedTextOverlay
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors

/** Читаем только выбранный документ. Ограничение применяется и при неизвестном размере SAF. */
private fun readTextTrack(view: View, source: String, active: () -> Boolean): String {
    check(active())
    val uri = Uri.parse(source)
    require(uri.scheme == "content")
    val bytes = ByteArrayOutputStream()
    requireNotNull(view.context.contentResolver.openInputStream(uri)).use { stream ->
        val buffer = ByteArray(16384)
        while (true) {
            check(active())
            val size = stream.read(buffer)
            if (size < 0) break
            require(bytes.size() + size <= 8 * 1024 * 1024)
            bytes.write(buffer, 0, size)
        }
    }
    return bytes.toString("UTF-8").removePrefix("\uFEFF").also { require(it.isNotBlank()) }
}

/** Нативный слой внутри прямоугольника видео, включая поворот и чёрные поля. */
class LocalAssOverlay(private val video: SyncVideoView, host: FrameLayout) : SubtitleLayer {
    private val layer = ImageView(host.context).apply {
        scaleType = ImageView.ScaleType.FIT_XY
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
    }
    private var source: String? = null
    private val text = TimedTextOverlay(video, host)
    private var format: String? = null
    @Volatile private var session = 0
    private var renderer: Renderer? = null
    private val worker = Executors.newSingleThreadExecutor()

    init {
        host.addView(layer, FrameLayout.LayoutParams(-1, -1))
        layer.addOnLayoutChangeListener { _, l, t, r, b, ol, ot, or, ob ->
            if ((r-l != or-ol || b-t != ob-ot) && !isText()) restart()
        }
        video.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(v: View) = Unit
            override fun onViewDetachedFromWindow(v: View) {
                setSource(null)
                worker.shutdown()
            }
        })
    }

    override fun onFrameAvailable() {
        renderer?.wake()
    }

    private fun isText() = format == "srt" || format == "vtt"

    override fun setSource(uri: String?) = setSource(uri, null)

    override fun setSource(uri: String?, format: String?) {
        val next = uri?.takeIf { it.isNotBlank() }
        if (next == source && this.format == format) return
        this.format = format
        source = next
        restart()
    }

    private fun restart() {
        session++
        text.show(null)
        renderer?.let {
            layer.removeCallbacks(it)
            worker.execute { it.release() }
        }
        renderer = null
        layer.setImageDrawable(null)
        video.setFrameClockEnabled(false)
        val uri = source ?: return
        if (worker.isShutdown) return
        if (isText()) {
            val token = session
            val type = requireNotNull(format)
            video.setFrameClockEnabled(true)
            worker.execute {
                val parsed = try {
                    TimedText(type, readTextTrack(layer, uri) { token == session })
                } catch (_: Exception) { null }
                layer.post {
                    if (token != session) return@post
                    if (parsed == null) {
                        video.subtitleError(uri)
                        setSource(null)
                    } else text.show(parsed)
                }
            }
            return
        }
        if (layer.width == 0 || layer.height == 0) return
        val ratio = minOf(1.0, 1920.0 / layer.width, 1080.0 / layer.height)
        val next = Renderer(session, (layer.width * ratio).toInt().coerceAtLeast(1),
            (layer.height * ratio).toInt().coerceAtLeast(1))
        renderer = next
        video.setFrameClockEnabled(true)
        next.load(uri)
    }

    /** Только один кадр в работе. После выдачи результата берём свежую метку. */
    private inner class Renderer(val token: Int, val width: Int, val height: Int) : Runnable {
        private lateinit var decoder: AssSubtitleDecoder
        fun release() { if (::decoder.isInitialized) decoder.release() }
        private lateinit var cadence: SubtitleCadence
        private var prepared: SubtitleFrame? = null
        private var image: Bitmap? = null
        private var busy = true

        fun wake() {
            if (busy || prepared != null) return
            layer.removeCallbacks(this)
            run()
        }

        private var dirty = true
        private var lastTime = -1L
        private var generation = -1L
        private fun failure() {
            layer.post {
                if (token != session) return@post
                source?.let(video::subtitleError)
                setSource(null)
            }
        }

        fun load(uri: String) {
            worker.execute {
                try {
                    val content = readTextTrack(layer, uri) { token == session }
                    SeasonFonts.load(layer.context, uri, { token == session }) { dir ->
                        check(token == session)
                        decoder = AssSubtitleDecoder(width, height, dir)
                        check(decoder.loadContent(content))
                    }
                    decoder.setFontScale(1f)
                    cadence = SubtitleCadence(decoder.eventBoundaries())
                    layer.post { resumeRendering() }
                } catch (_: Exception) { failure() }
                catch (_: LinkageError) { failure() }
            }
        }

        private fun resumeRendering() {
            busy = false
            run()
        }

        override fun run() {
            if (token != session) return
            val now = System.nanoTime()
            // Бюджет на libass, загрузку bitmap и композицию. Выбираем только известные PTS.
            val hz = layer.display?.refreshRate?.takeIf { it > 0 } ?: 60f
            val budgetNs = (3_000_000_000.0 / hz).toLong().coerceAtMost(50_000_000L)
            val visible = video.subtitleFrame(now + budgetNs)
            if (visible == null) {
                layer.postOnAnimation(this)
                return
            }
            prepared?.let { target ->
                if (visible != target && video.upcomingSubtitleFrame() == target) {
                    layer.postOnAnimation(this)
                    return
                }
                if (visible == target || (target.fallback && visible.fallback && visible.generation == target.generation)) {
                    image?.let(layer::setImageBitmap)
                } else {
                    dirty = true
                    lastTime = -1
                }
                image = null
                prepared = null
            }
            val shown = visible.generation == generation && visible.timeMs == lastTime
            val frame = if (shown) video.upcomingSubtitleFrame() else visible
            if (frame == null) {
                layer.postOnAnimation(this)
                return
            }
            val reset = dirty || generation != frame.generation
            dirty = false
            generation = frame.generation
            lastTime = frame.timeMs
            val due = cadence.accept(frame.timeMs, if (frame.fallback) now else frame.releaseTimeNs, video.subtitleFps)
            if (!reset && !due) {
                // Ждём выдачи пропущенного кадра, иначе на следующем тике повторно обработаем предыдущий.
                prepared = frame
                layer.postOnAnimation(this)
                return
            }
            busy = true
            worker.execute {
                try {
                    val bitmap = decoder.renderChanged(frame.timeMs, reset)?.copy(Bitmap.Config.ARGB_8888, false)
                    layer.post {
                        if (token != session) return@post
                        prepared = frame
                        image = bitmap
                        if (frame.fallback) layer.postOnAnimation { resumeRendering() }
                        else resumeRendering()
                    }
                } catch (_: Exception) { failure() }
                catch (_: LinkageError) { failure() }
            }
        }
    }
}
