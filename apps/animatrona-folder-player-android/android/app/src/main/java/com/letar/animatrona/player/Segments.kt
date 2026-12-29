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

private fun Signature.read(source: MediaExtractor, start: Double, active: () -> Boolean) {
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
            }
            // На некоторых устройствах системный экстрактор вообще не показывает AC-3.
            val audio = index?.let { extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME) }
            val useVideo = intro && android.os.Build.VERSION.SDK_INT >= 28 &&
                (audio == null || audio == "audio/ac3" || audio == "audio/eac3")
            val track = if (useVideo) {
                (0 until extractor.trackCount).firstOrNull {
                    extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true
                }
            } else index
            if (track == null) return null
            val format = extractor.getTrackFormat(track)
            val duration = format.getLong(MediaFormat.KEY_DURATION) / 1e6
            if (duration < 480 || !active()) return null
            val codec = format.getString(MediaFormat.KEY_MIME).orEmpty()
            extractor.selectTrack(track)
            val result = if (useVideo && android.os.Build.VERSION.SDK_INT >= 28) {
                val frames = ArrayList<Pair<Long, Int>>()
                while (active() && frames.size < 24000) {
                    val time = extractor.sampleTime
                    if (time !in 0L until 300000000L) break
                    val size = extractor.sampleSize
                    if (size <= 0) break
                    frames.add(time to size.toInt())
                    if (!extractor.advance()) break
                }
                if (!active()) return null
                videoSignature(codec, frames)
            } else {
                Signature(codec).also { it.read(extractor, if (intro) 0.0 else duration - 240, active) }
            }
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
