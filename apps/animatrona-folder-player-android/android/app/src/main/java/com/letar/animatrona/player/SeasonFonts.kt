package com.letar.animatrona.player

import android.content.Context
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import com.facebook.react.bridge.ReadableArray
import java.io.File

/** В памяти остаются только URI текущего обхода. У всех дорожек сезона один список. */
internal object SeasonFonts {
    private const val LIMIT = 32
    private const val MIB = 1024 * 1024
    @Volatile private var groups: Map<String, List<String>> = emptyMap()

    fun clear() { groups = emptyMap() }

    fun replace(rows: ReadableArray) {
        val result = mutableMapOf<String, List<String>>()
        for (i in 0 until rows.size()) {
            val row = rows.getMap(i) ?: continue
            val fonts = row.getArray("fonts") ?: continue
            val files = (0 until minOf(LIMIT, fonts.size())).mapNotNull { fonts.getString(it) }
            val tracks = row.getArray("tracks") ?: continue
            for (j in 0 until tracks.size()) tracks.getString(j)?.let { result[it] = files }
        }
        groups = result
    }

    private fun directory(context: Context) = File(context.cacheDir, "ass-season")

    @Synchronized fun clean(context: Context) {
        directory(context).deleteRecursively()
    }

    /** libass считывает каталог при инициализации. Не сохраняем копии между сеансами. */
    @Synchronized fun <T> load(context: Context, track: String, active: () -> Boolean, init: (String?) -> T): T {
        val snapshot = groups
        val files = snapshot[track] ?: return init(null)
        val dir = directory(context)
        clean(context)
        if (!dir.mkdir()) return init(null)
        try {
            var remaining = 32 * MIB
            val buffer = ByteArray(16384)
            var accepted = 0
            for ((index, source) in files.withIndex()) {
                if (!active() || snapshot !== groups || remaining <= 0) break
                val target = File(dir, "font-$index.ttf")
                try {
                    val uri = Uri.parse(source)
                    require(uri.scheme == "content")
                    requireNotNull(context.contentResolver.openInputStream(uri)).use { input ->
                        target.outputStream().use { output ->
                            var size = 0
                            while (true) {
                                check(active() && snapshot === groups)
                                val count = input.read(buffer, 0, minOf(buffer.size, remaining + 1))
                                if (count < 0) break
                                size += count
                                remaining -= count
                                require(count > 0 && size <= 8 * MIB && remaining >= 0)
                                output.write(buffer, 0, count)
                            }
                            require(size >= 12)
                        }
                    }
                    if (Build.VERSION.SDK_INT >= 26) requireNotNull(Typeface.Builder(target).build())
                    else Typeface.createFromFile(target)
                    accepted++
                } catch (_: Exception) {
                    if (target.exists() && !target.delete()) return init(null)
                }
            }
            return init(dir.absolutePath.takeIf { accepted > 0 && snapshot === groups && active() })
        } finally {
            clean(context)
        }
    }
}
