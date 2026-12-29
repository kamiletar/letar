package com.letar.animatrona.player

import kotlin.math.*

/** B-кадры приходят в порядке декодирования. Сопоставляем по времени показа. */
internal fun videoSignature(codec: String, frames: List<Pair<Long, Int>>): Signature {
    val result = Signature(codec)
    for ((us, bytes) in frames.sortedBy { it.first }) {
        if (result.count == result.sizes.size) break
        result.times[result.count] = us / 1e6
        // Сглаживаем выбросы размера ключевых кадров и почти пустых чёрных кадров.
        result.sizes[result.count++] = (ln(bytes.coerceAtLeast(500).toDouble()) * 100).roundToInt()
    }
    return result
}

/** Только размеры сжатых пакетов и их время. Декодер и поверхность плеера не нужны. */
internal class Signature(val codec: String) {
    val sizes = IntArray(24000)
    val times = DoubleArray(sizes.size)
    var count = 0
    val rate get() = (count - 1) / (times[count - 1] - times[0])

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
        val video = codec.startsWith("video/")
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
        // Размер видеокадра зависит от соседних кадров. Сверяем перекрывающиеся окна.
        val window = if (video) block else second
        var start = -1
        var end = -1
        var from = 0
        var to = 0
        for (i in first..last - window step second) {
            if (score(other, i, i + delta, window, 1) < (if (video) 0.55 else 0.5)) continue
            if (start < 0 || i - end > (if (video) 6 else 2) * second) start = i
            end = i + window
            if (end - start > to - from) {
                from = start
                to = end
            }
        }
        if ((to - from) / hz !in 28.0..150.0 || score(other, from, from + delta, to - from, 1) < 0.58) return null
        if (video) {
            // Отбрасываем ненадёжные края. Первые и последние окна могут захватить сюжет.
            val left = (from..from + window - second step second).firstOrNull {
                score(other, it, it + delta, second, 1) >= 0.6
            }
            from = left ?: (from + window - second)
            val right = (to - second downTo to - window step second).firstOrNull {
                score(other, it, it + delta, second, 1) >= 0.7
            }
            to = right?.plus(second) ?: (to - window - second)
        }
        if (video && to - from < 28 * hz) return null
        val begin = times[from]
        val finish = times[to - 1] + 1 / hz
        if (intro && begin > (if (video) 260 else 190) || !intro && finish < duration - 150) return null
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
