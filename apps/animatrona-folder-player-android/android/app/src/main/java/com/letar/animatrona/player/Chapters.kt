package com.letar.animatrona.player

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import java.nio.ByteBuffer
import java.nio.channels.FileChannel

/** Обходим только заголовки EBML. Кластеры с видео пропускаем целиком. */
internal class Chapters(private val file: FileChannel) {
    private val buffer = ByteBuffer.allocate(8192)
    private var base = -8192L
    private var pos = 0L
    private var budget = 12000
    private val chapters = Arguments.createArray()

    private fun byte(): Int {
        if (pos < base || pos - base >= buffer.limit()) {
            buffer.clear()
            base = pos
            require(file.read(buffer, base) > 0)
            buffer.flip()
        }
        return buffer.get((pos++ - base).toInt()).toInt() and 255
    }

    private fun integer(count: Int, prefix: Long = 0): Long {
        require(count in 0..8)
        var value = prefix
        repeat(count) { value = (value shl 8) or byte().toLong() }
        return value
    }

    private fun vint(id: Boolean): Long {
        val head = byte()
        require(head != 0)
        val more = Integer.numberOfLeadingZeros(head) - 24
        val mask = 128 shr more
        val value = integer(more, (if (id) head else head and (mask - 1)).toLong())
        return if (!id && value == (1L shl (7 * (more + 1))) - 1) -1 else value
    }

    private fun walk(limit: Long, depth: Int) {
        require(depth <= 8)
        var title = ""
        var start = -1L
        var end = -1L
        while (pos < limit) {
            require(--budget > 0)
            val id = vint(true)
            val size = vint(false)
            val until = if (size == -1L && id == 0x18538067L) limit else pos + size
            require(until in pos..limit)
            when (id) {
                0x18538067L, 0x45B9L, 0xB6L -> walk(until, depth + 1)
                0x1043A770L -> {
                    require(size in 1..2097152)
                    walk(until, depth + 1)
                    pos = limit
                    return
                }
                0x91L, 0x92L -> {
                    require(size in 1..8)
                    val value = integer(size.toInt())
                    if (id == 0x91L) start = value else end = value
                }
                0x80L -> if (title.isEmpty()) {
                    while (pos < until) {
                        val tag = vint(true)
                        val length = vint(false)
                        require(length in 0..(until - pos))
                        if (tag == 0x85L && length in 1..256) {
                            title = String(ByteArray(length.toInt()) { byte().toByte() }, Charsets.UTF_8)
                        } else pos += length
                    }
                }
            }
            pos = until
        }
        if (title.isNotBlank() && start >= 0 && chapters.size() < 256) {
            chapters.pushMap(Arguments.createMap().apply {
                putString("title", title)
                putDouble("start", start / 1e9)
                if (end >= 0) putDouble("end", end / 1e9)
            })
        }
    }

    fun read(): WritableArray {
        walk(file.size(), 0)
        return chapters
    }
}
