package com.letar.animatrona.player

import android.content.ContentResolver
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.util.Base64
import android.util.LruCache
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import java.io.ByteArrayOutputStream
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/** Один декодер на библиотеку. Миниатюры не записываются рядом с видео. */
internal class PreviewModule(private val resolver: ContentResolver) {
    private val worker = Executors.newSingleThreadExecutor()
    private val pending = ConcurrentHashMap.newKeySet<Int>()
    private data class Frame(val jpeg: String?, val seconds: Double, val height: Int)
    private val cache = object : LruCache<String, Frame>(6 * 1024 * 1024) {
        override fun sizeOf(key: String, value: Frame) = 256 + key.length * 2 + (value.jpeg?.length ?: 0) * 2
    }

    private fun extract(path: String): Frame {
        val uri = Uri.parse(path)
        require(uri.scheme == ContentResolver.SCHEME_CONTENT)
        val reader = MediaMetadataRetriever()
        try {
            requireNotNull(resolver.openFileDescriptor(uri, "r")).use { reader.setDataSource(it.fileDescriptor) }
            val duration = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
            val height = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
            val at = duration.coerceIn(0, 3600000) * 310
            val mode = MediaMetadataRetriever.OPTION_CLOSEST_SYNC
            val frame = if (Build.VERSION.SDK_INT >= 27) {
                reader.getScaledFrameAtTime(at, mode, 420, 260)
            } else {
                reader.getFrameAtTime(at, mode)?.let { original ->
                    val scale = minOf(420f / original.width, 260f / original.height, 1f)
                    Bitmap.createScaledBitmap(original, maxOf(1, (original.width * scale).toInt()),
                        maxOf(1, (original.height * scale).toInt()), true).also {
                        if (original !== it) original.recycle()
                    }
                }
            }
            val jpeg = frame?.let {
                try {
                    val bytes = ByteArrayOutputStream()
                    it.compress(Bitmap.CompressFormat.JPEG, 80, bytes)
                    Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)
                } finally { it.recycle() }
            }
            return Frame(jpeg, duration / 1000.0, height)
        } finally { reader.release() }
    }

    fun request(path: String, token: Int, promise: Promise) {
        pending.add(token)
        worker.execute {
            if (token !in pending) {
                promise.resolve(null)
                return@execute
            }
            val result = try { cache.get(path) ?: extract(path) } catch (_: Exception) { null }
            if (!pending.remove(token) || result == null) {
                promise.resolve(null)
                return@execute
            }
            cache.put(path, result)
            promise.resolve(Arguments.createMap().apply {
                putString("jpeg", result.jpeg)
                putDouble("seconds", result.seconds)
                putInt("height", result.height)
            })
        }
    }

    fun cancel(token: Int) { pending.remove(token) }
    fun clear() {
        pending.clear()
        worker.execute { cache.evictAll() }
    }
    fun close() {
        pending.clear()
        worker.shutdownNow()
    }
}
