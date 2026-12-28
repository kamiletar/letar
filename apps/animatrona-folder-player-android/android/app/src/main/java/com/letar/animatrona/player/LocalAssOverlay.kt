package com.letar.animatrona.player

import android.graphics.Bitmap
import android.net.Uri
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import com.letar.exoplayer.ass.AssSubtitleDecoder
import com.letar.exoplayer.sync.SubtitleLayer
import com.letar.exoplayer.sync.SyncVideoView
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors

/** Читаем только выбранный документ. Ограничение применяется и при неизвестном размере SAF. */
private fun readTextTrack(view: View, source: String): String {
    val uri = Uri.parse(source)
    require(uri.scheme == "content")
    val bytes = ByteArrayOutputStream()
    requireNotNull(view.context.contentResolver.openInputStream(uri)).use { stream ->
        val buffer = ByteArray(16384)
        while (true) {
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
    private var session = 0
    private var renderer: Renderer? = null
    private val worker = Executors.newSingleThreadExecutor()

    init {
        host.addView(layer, FrameLayout.LayoutParams(-1, -1))
        layer.addOnLayoutChangeListener { _, l, t, r, b, ol, ot, or, ob ->
            if (r-l != or-ol || b-t != ob-ot) restart()
        }
        video.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(v: View) = Unit
            override fun onViewDetachedFromWindow(v: View) {
                setSource(null)
                worker.shutdown()
            }
        })
    }

    override fun setSource(uri: String?) {
        val next = uri?.takeIf { it.isNotBlank() }
        if (next == source) return
        source = next
        restart()
    }

    private fun restart() {
        session++
        renderer?.let {
            layer.removeCallbacks(it)
            worker.execute { it.decoder.release() }
        }
        renderer = null
        layer.setImageDrawable(null)
        video.setFrameClockEnabled(false)
        val uri = source ?: return
        if (worker.isShutdown || layer.width == 0 || layer.height == 0) return
        val ratio = minOf(1.0, 1920.0 / layer.width, 1080.0 / layer.height)
        val decoder = AssSubtitleDecoder((layer.width * ratio).toInt().coerceAtLeast(1),
            (layer.height * ratio).toInt().coerceAtLeast(1))
        val next = Renderer(session, decoder)
        renderer = next
        video.setFrameClockEnabled(true)
        next.load(uri)
    }

    /** Только один кадр в работе. После выдачи результата берём свежую метку. */
    private inner class Renderer(val token: Int, val decoder: AssSubtitleDecoder) : Runnable {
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
                    check(decoder.loadContent(readTextTrack(layer, uri)))
                    decoder.setFontScale(1f)
                    layer.post(this)
                } catch (_: Exception) { failure() }
                catch (_: LinkageError) { failure() }
            }
        }

        override fun run() {
            if (token != session) return
            val frame = video.subtitleFrame() ?: run { layer.postOnAnimation(this); return }
            if (frame.generation == generation && frame.timeMs == lastTime) {
                layer.postOnAnimation(this)
                return
            }
            val reset = generation != frame.generation
            generation = frame.generation
            lastTime = frame.timeMs
            worker.execute {
                try {
                    val bitmap = decoder.renderChanged(frame.timeMs, reset)?.copy(Bitmap.Config.ARGB_8888, false)
                    layer.post {
                        if (token != session) return@post
                        if (video.subtitleFrame()?.generation == generation && bitmap != null) {
                            layer.setImageBitmap(bitmap)
                        }
                        layer.postOnAnimation(this)
                    }
                } catch (_: Exception) { failure() }
                catch (_: LinkageError) { failure() }
            }
        }
    }
}
