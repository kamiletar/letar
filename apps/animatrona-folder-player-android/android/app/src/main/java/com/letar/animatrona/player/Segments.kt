package com.letar.animatrona.player

import android.content.ContentResolver
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.system.Os
import android.util.LruCache
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import java.nio.ByteBuffer
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.*

/** Только размеры сжатых пакетов и их время. Декодер и поверхность плеера не нужны. */
private class Signature(val codec: String) {
    val sizes = IntArray(24000)
    val times = DoubleArray(sizes.size)
    var count = 0
    val rate get() = (count - 1) / (times[count - 1] - times[0])

    fun read(source: MediaExtractor, start: Double, active: () -> Boolean) {
        if (start > 0) source.seekTo((start * 1e6).toLong(), MediaExtractor.SEEK_TO_PREVIOUS_SYNC)
        val data = ByteBuffer.allocateDirect(65536)
        while (count < sizes.size && active()) {
            val t = source.sampleTime / 1e6
            if (t < 0 || t >= start + 240) break
            if (t >= start) {
                val n = source.readSampleData(data, 0)
                if (n <= 0 || n > data.capacity()) break
                sizes[count] = n
                times[count++] = t
            }
            if (!source.advance()) break
        }
    }

    /** Нормированная корреляция. Постоянный битрейт и тишина не дают сигнала. */
    private fun score(other: Signature, i: Int, j: Int, length: Int, step: Int): Double {
        var a = 0.0
        var b = 0.0
        var aa = 0.0
        var ab = 0.0
        var bb = 0.0
        var n = 0
        for (k in 0 until length step step) {
            val x = sizes[i + k].toDouble()
            val y = other.sizes[j + k].toDouble()
            a += x
            b += y
            aa += x * x
            ab += x * y
            bb += y * y
            n++
        }
        val va = aa * n - a * a
        val vb = bb * n - b * b
        if (min(va, vb) < 4.0 * n * n) return 0.0
        return (ab * n - a * b) / sqrt(va * vb)
    }

    fun match(other: Signature, intro: Boolean, duration: Double, active: () -> Boolean): Pair<Double, Double>? {
        if (codec != other.codec || min(count, other.count) < 500) return null
        val hz = rate
        if (hz !in 15.0..100.0 || abs(hz - other.rate) > 0.1) return null
        val block = (4 * hz).roundToInt()
        // Голосуют разнесённые окна. У совпавших участков один сдвиг на всю заставку.
        val votes = IntArray(count + other.count)
        for (i in 0..count - block step block) {
            if (!active()) return null
            for (j in 0..other.count - block) {
                if (score(other, i, j, block, max(1, block / 48)) > 0.63) votes[count + j - i]++
            }
        }
        val best = votes.indices.maxByOrNull { votes[it] } ?: return null
        if (votes[best] < 6) return null
        val delta = best - count
        val first = max(0, -delta)
        val last = min(count, other.count - delta)
        val second = hz.roundToInt()
        var start = -1
        var end = -1
        var from = 0
        var to = 0
        for (i in first..last - second step second) {
            if (score(other, i, i + delta, second, 1) < 0.5) continue
            if (start < 0 || i - end > 2 * second) start = i
            end = i + second
            if (end - start > to - from) {
                from = start
                to = end
            }
        }
        if ((to - from) / hz !in 28.0..150.0 || score(other, from, from + delta, to - from, 1) < 0.58) return null
        val begin = times[from]
        val finish = times[to - 1] + 1 / hz
        if (intro && begin > 190 || !intro && finish < duration - 150) return null
        // У границы файла последний неполный блок тоже проверяем перед переходом.
        val tail = last - to
        val complete = !intro && last == count && tail in 1 until second &&
            score(other, to, to + delta, tail, 1) > 0.5
        // Некоторые AAC-кодеры дополняют конец одинаковыми пакетами тишины.
        // Считаем это хвостом лишь при совпадении в обеих сериях.
        val padding = !intro && duration - finish in 0.0..0.5 && count > to &&
            (to until count).all { sizes[it] == sizes[to] } &&
            (to + delta until other.count).all { other.sizes[it] == sizes[to] } &&
            other.count - (to + delta) in 1..second
        val boundary = when {
            padding -> duration
            complete -> times[last - 1] + 1 / hz
            // Точность сравнения — секунда. Оставляем пограничный кадр зрителю.
            else -> floor(finish)
        }
        return begin to min(duration, boundary)
    }
}

internal class Segments(private val resolver: ContentResolver) {
    private val worker = Executors.newSingleThreadExecutor()
    private val generation = AtomicInteger()
    private val cache = LruCache<String, Signature>(8)

    fun cancel() { generation.incrementAndGet() }
    fun clear() {
        cancel()
        worker.execute { cache.evictAll() }
    }

    fun close() {
        cancel()
        worker.shutdownNow()
    }

    private fun open(path: String): ParcelFileDescriptor {
        val uri = Uri.parse(path)
        require(uri.scheme == "content")
        return requireNotNull(resolver.openFileDescriptor(uri, "r"))
    }

    fun chapters(path: String, promise: Promise) {
        worker.execute {
            try {
                ParcelFileDescriptor.AutoCloseInputStream(open(path)).use {
                    promise.resolve(Chapters(it.channel).read())
                }
            } catch (_: Exception) { promise.resolve(Arguments.createArray()) }
        }
    }

    private fun signature(path: String, intro: Boolean, active: () -> Boolean): Signature? = open(path).use { fd ->
        val stat = Os.fstat(fd.fileDescriptor)
        val key = "$path:${stat.st_size}:${stat.st_mtime}:$intro"
        cache.get(key)?.let { return it }
        val extractor = MediaExtractor()
        try {
            extractor.setDataSource(fd.fileDescriptor)
            // Для поиска повторов предпочитаем оригинал. Звук воспроизведения не меняется.
            val index = (0 until extractor.trackCount).filter {
                extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
            }.minByOrNull {
                val language = extractor.getTrackFormat(it).getString(MediaFormat.KEY_LANGUAGE)?.lowercase()
                if (language == "ja" || language == "jpn") 0 else 1
            } ?: return null
            val format = extractor.getTrackFormat(index)
            val duration = format.getLong(MediaFormat.KEY_DURATION) / 1e6
            if (duration < 480 || !active()) return null
            extractor.selectTrack(index)
            val result = Signature(format.getString(MediaFormat.KEY_MIME).orEmpty())
            result.read(extractor, if (intro) 0.0 else duration - 240, active)
            if (active() && stat.st_size > 0) cache.put(key, result)
            result
        } finally { extractor.release() }
    }

    fun detect(path: String, reference: String, intro: Boolean, duration: Double, promise: Promise) {
        val token = generation.get()
        val active = { token == generation.get() }
        worker.execute {
            val result = try {
                if (!active() || path == reference) null else {
                    val current = signature(path, intro, active)
                    val other = if (current != null && active()) signature(reference, intro, active) else null
                    if (current == null || other == null) null else current.match(other, intro, duration, active)
                }
            } catch (_: Exception) { null }
            promise.resolve(result?.let {
                Arguments.createMap().apply {
                    putDouble("start", it.first)
                    putDouble("end", it.second)
                }
            })
        }
    }
}
