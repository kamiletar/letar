package com.letar.syncproof

import android.app.Activity
import com.letar.exoplayer.sync.TimedText
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.DocumentsContract as Docs
import android.util.Log
import android.widget.LinearLayout
import android.widget.TextView
import androidx.media3.common.C
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.soloader.SoLoader
import com.letar.exoplayer.sync.SyncVideoView

/** Изолированный тест на телефоне. Читает только восемь файлов контрольного набора. */
class Probe : Activity() {
    private lateinit var screen: LinearLayout
    private lateinit var status: TextView
    private var view: SyncVideoView? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        SoLoader.init(this, OpenSourceMergedSoMapping)
        screen = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(20,120,20,80) }
        status = TextView(this)
        screen.addView(status)
        setContentView(screen)
        checkFrameClock()
        for ((format, source) in listOf(
            "srt" to "\uFEFF1\r\n00:00:01,000 --> 00:00:02,000\r\nПривет\r\nмир\r\n",
            "vtt" to "WEBVTT\n\ncue\n00:01.000 --> 00:02.000\nПривет\nмир\n"
        )) {
            val text = TimedText(format, source)
            check(text.lines(999).isEmpty())
            check(text.lines(1000).single() == "Привет\nмир")
            check(text.lines(2000).isEmpty())
            check(text.lines(1500).single().startsWith("Привет"))
            check(runCatching { TimedText(format, "ошибка") }.isFailure)
        }
        report("Проверены SRT и WebVTT")
        report("Проверены часы 0,5×, 1×, 2×")
        val root = contentResolver.persistedUriPermissions.firstOrNull { it.isReadPermission }?.uri
        if (root == null) {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), 1)
        } else runTest(root)
    }

    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        super.onActivityResult(request, result, data)
        val tree = data?.data ?: return
        contentResolver.takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        runTest(tree)
    }

    private fun report(message: String) {
        Log.i("SafProof", message)
        status.append(message + "\n")
    }

    private fun runTest(tree: Uri) {
        report("SAF " + tree.authority)
        Thread {
            try {
                fun find(vararg names: String): String {
                    var id = Docs.getTreeDocumentId(tree)
                    for (name in names) {
                        val uri = Docs.buildChildDocumentsUriUsingTree(tree, id)
                        id = contentResolver.query(uri, arrayOf(Docs.Document.COLUMN_DOCUMENT_ID,
                            Docs.Document.COLUMN_DISPLAY_NAME), null, null, null)!!.use { cursor ->
                            while (cursor.moveToNext()) if (cursor.getString(1) == name) return@use cursor.getString(0)
                            error("Нет файла контрольного набора")
                        }
                    }
                    return Docs.buildDocumentUriUsingTree(tree,id).toString()
                }
                val multi = runCatching { find("Multi.mkv") }.getOrNull()
                val videos = listOf(multi ?: find("Тест - 01.mkv"), find("Тест - 02.mkv"))
                val audio = listOf("01","02").map { find("Audio","Studio A","Тест - $it.mka") }
                val missing = Docs.buildDocumentUriUsingTree(tree, Docs.getTreeDocumentId(tree) + "/missing-proof.mka").toString()
                val other = find("Audio","Studio B","Тест - 01.mka")
                runOnUiThread {
                    if (isDestroyed) return@runOnUiThread
                    fun play(i: Int) {
                        view?.let { screen.removeView(it) }
                        val v = SyncVideoView(this)
                        view = v
                        screen.addView(v,LinearLayout.LayoutParams(-1,0,1f))
                        v.setVolume(0.15f)
                        v.setAudioSource(audio[i])
                        // Собираем пару HTTPS без запуска загрузки или сетевых запросов.
                        if (i == 0) {
                            val method = SyncVideoView::class.java.getDeclaredMethod("buildMediaSource", Uri::class.java)
                                .apply { isAccessible = true }
                            fun clips(uri: String): Boolean {
                                val source = method.invoke(v, Uri.parse(uri))!!
                                return source.javaClass.getDeclaredField("clipDurations")
                                    .apply { isAccessible = true }.getBoolean(source)
                            }
                            check(!clips(videos[i]))
                            v.setAudioSource("https://example.invalid/audio.m4a")
                            check(clips("https://example.invalid/video.mp4"))
                            v.setAudioSource(audio[i])
                            report("Профили SAF и HTTPS проверены")
                        }
                        v.setFrameClockEnabled(true)
                        v.setVideoSource(videos[i])
                        v.setPaused(false)
                        // Только тестовый хост имеет доступ к внутреннему состоянию.
                        fun player() = SyncVideoView::class.java.getDeclaredField("exoPlayer")
                            .apply { isAccessible = true }.get(v) as ExoPlayer
                        var switched = false
                        var target: String? = null
                        var attempts = 0
                        var phase = 0
                        fun tick() {
                            if (view !== v || isDestroyed) return
                            val p = player()
                            val pos = p.currentPosition
                            val tracks = p.currentTracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO && it.isSelected }
                                .map { it.mediaTrackGroup.id.substringBefore(":") }
                            val error = p.playerError
                            if (error != null && phase == 4) {
                                report("Недоступная дорожка: " + error.errorCodeName)
                                phase = 5
                                v.setAudioSource(null)
                                v.postDelayed({ tick() }, 200)
                                return
                            }
                            if (error != null) { report(error.errorCodeName); return }
                            if (phase > 0 && p.playbackState == Player.STATE_READY) {
                                check(!p.playWhenReady && kotlin.math.abs(pos - 3000L) < 1000L)
                                check(tracks.size == 1)
                                if (phase == 1) {
                                    check(tracks.single() == "1")
                                    report("B готова, позиция $pos")
                                    phase = 2
                                    v.setAudioSource(null)
                                } else {
                                    val groups = p.currentTracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO }
                                    check(groups.none { it.mediaTrackGroup.id.startsWith("1:") })
                                    val keys = groups.flatMap { group ->
                                        (0 until group.length).map { v.trackKey(group, it) to group.isTrackSelected(it) }
                                    }
                                    if (phase == 2 && multi != null) {
                                        check(keys.size == 2)
                                        target = keys.single { !it.second }.first
                                        report("Встроенные: $keys")
                                        v.setEmbeddedTrack(target)
                                        phase = 3
                                        v.postDelayed({ tick() }, 200)
                                        return
                                    }
                                    if (target != null && keys.single { it.second }.first != target) {
                                        check(++attempts < 15)
                                        v.postDelayed({ tick() }, 200)
                                        return
                                    }
                                    if (phase != 5) {
                                        report("Встроенная готова, позиция $pos, выбор $target")
                                        phase = 4
                                        v.setAudioSource(missing)
                                        v.postDelayed({ tick() }, 200)
                                        return
                                    }
                                    report("Возврат после ошибки, позиция $pos, выбор $target")
                                    phase = 0
                                    v.setPaused(false)
                                }
                            }
                            if (p.playbackState == Player.STATE_ENDED) {
                                report("0${i+1} конец $pos / ${p.duration} мс")
                                if (i == 0) play(1)
                                return
                            }
                            if (pos > 1000 && !switched) {
                                val frame = requireNotNull(v.subtitleFrame())
                                check(!frame.fallback && kotlin.math.abs(frame.timeMs - pos) < 250L)
                                report("PTS: ${frame.timeMs} мс, часы: $pos, поколение ${frame.generation}")
                                v.setFrameClockEnabled(false)
                                check(v.subtitleFrame() == null)
                                report("0${i+1} источник $tracks, длительность ${p.duration}")
                                check(tracks == listOf("1"))
                                switched = true
                                if (i == 0) {
                                    v.setPaused(true)
                                    v.postDelayed({
                                        if (view !== v) return@postDelayed
                                        report("Пауза ${player().currentPosition - pos} мс")
                                        v.seek(3f)
                                        val before = player()
                                        v.setAudioSource(other)
                                        check(player() === before && !player().playWhenReady) {
                                            "Смена звука пересоздала плеер или сбросила паузу"
                                        }
                                        check(kotlin.math.abs(player().currentPosition - 3000L) < 1000L)
                                        report("Смена A → B, позиция ${player().currentPosition}")
                                        phase = 1
                                    },500)
                                }
                            }

                            v.postDelayed({ tick() },200)
                        }
                        tick()
                    }
                    play(0)
                }
            } catch (e: Exception) {
                runOnUiThread { report("SAF: " + e.javaClass.simpleName) }
            }
        }.start()
    }

    override fun onDestroy() {
        view?.release()
        view = null
        super.onDestroy()
    }
}
