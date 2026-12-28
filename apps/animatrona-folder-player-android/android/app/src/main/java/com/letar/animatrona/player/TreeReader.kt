package com.letar.animatrona.player

import android.content.ContentResolver
import android.database.Cursor
import android.net.Uri
import android.os.CancellationSignal
import android.provider.DocumentsContract as Docs
import android.provider.DocumentsContract.Document
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap

/** Один обход на рабочем потоке. Между порциями держим не более одного курсора. */
internal class TreeReader(val token: Int, private val resolver: ContentResolver, private val tree: Uri) {
    private data class Directory(val id: String, val prefix: String, val depth: Int)
    private val columns = arrayOf(Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME, Document.COLUMN_MIME_TYPE)
    private val root = Docs.getTreeDocumentId(tree)
    private val queue = ArrayDeque(listOf(Directory(root, "", 0)))
    private val seen = hashSetOf(root)
    private var cursor: Cursor? = null
    private var budget = 5000
    private var skipped = 0
    val signal = CancellationSignal()

    fun close() {
        cursor?.close()
        cursor = null
    }

    private fun advance() {
        close()
        queue.removeFirst()
    }

    fun page(): WritableMap {
        val files = Arguments.createArray()
        var steps = 0
        while (queue.isNotEmpty() && steps++ < 128) {
            signal.throwIfCanceled()
            val dir = queue.first()
            try {
                val rows = cursor ?: resolver.query(
                    Docs.buildChildDocumentsUriUsingTree(tree, dir.id), columns, null, null, null, signal
                )?.also { cursor = it } ?: error("Каталог недоступен")
                if (!rows.moveToNext()) {
                    if (rows.extras.getBoolean(Docs.EXTRA_LOADING)) skipped++
                    advance()
                    continue
                }
                if (--budget < 0) {
                    skipped++
                    close()
                    queue.clear()
                    break
                }
                val id = rows.getString(0)
                val name = rows.getString(1)
                if (id.isNullOrEmpty() || name.isNullOrBlank() || '/' in name || '\\' in name ||
                    name == "." || name == ".." || dir.prefix.length + name.length > 2048 || !seen.add(id)) {
                    skipped++
                    continue
                }
                val path = dir.prefix + name
                if (rows.getString(2) == Document.MIME_TYPE_DIR) {
                    if (dir.depth < 12) queue.addLast(Directory(id, "$path/", dir.depth + 1)) else skipped++
                } else {
                    files.pushMap(Arguments.createMap().apply {
                        putString("id", Docs.buildDocumentUriUsingTree(tree, id).toString())
                        putString("relativePath", path)
                    })
                }
            } catch (e: Exception) {
                if (dir.id == root || signal.isCanceled) throw e
                skipped++
                advance()
            }
        }
        return Arguments.createMap().apply {
            putArray("files", files)
            putInt("skipped", skipped)
            putBoolean("done", queue.isEmpty())
        }
    }
}
