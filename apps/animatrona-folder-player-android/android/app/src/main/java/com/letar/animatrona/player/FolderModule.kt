package com.letar.animatrona.player

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract as Docs
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.util.concurrent.Executors

class FolderPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext) = listOf(FolderModule(reactContext))
    override fun createViewManagers(reactContext: ReactApplicationContext) = emptyList<ViewManager<*, *>>()
}

/** Единственное сохранённое дерево. Обход читает только метаданные документов. */
class FolderModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val resolver = context.contentResolver
    private val io = Executors.newSingleThreadExecutor()
    private val read = Intent.FLAG_GRANT_READ_URI_PERMISSION
    private var pending: Promise? = null
    private val settings = context.getSharedPreferences("season", 0)
    @Volatile private var reader: TreeReader? = null
    private val request = 4812
    private val listener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != request) return
            val promise = pending ?: return
            pending = null
            val uri = data?.data
            if (resultCode != Activity.RESULT_OK) return promise.resolve(null)
            val required = read or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
            if (uri == null || uri.scheme != "content" || !Docs.isTreeUri(uri) ||
                (data.flags and required) != required) return promise.reject("denied", "Нет доступа")
            resolve(promise) {
                val name = folderName(uri)
                resolver.takePersistableUriPermission(uri, read)
                saved().filter { it != uri }.forEach { resolver.releasePersistableUriPermission(it, read) }
                settings.edit().putBoolean("chosen", true).apply()
                name
            }
        }
    }

    init { context.addActivityEventListener(listener) }

    override fun getName() = "SeasonFolder"

    private fun saved() = resolver.persistedUriPermissions
        .filter { it.isReadPermission && Docs.isTreeUri(it.uri) }
        .sortedByDescending { it.persistedTime }.map { it.uri }

    private fun folderName(tree: Uri): String {
        val root = Docs.buildDocumentUriUsingTree(tree, Docs.getTreeDocumentId(tree))
        return resolver.query(root, arrayOf(Docs.Document.COLUMN_DISPLAY_NAME), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null } ?: error("Папка недоступна")
    }

    private fun resolve(promise: Promise, work: () -> Any?) {
        io.execute {
            try {
                promise.resolve(work())
            } catch (_: SecurityException) {
                promise.reject("denied", "Доступ отозван")
            } catch (_: Exception) {
                promise.reject("missing", "Накопитель недоступен")
            }
        }
    }

    @ReactMethod
    fun restore(promise: Promise) = resolve(promise) { restoreName() }

    private fun restoreName(): String? {
        val tree = saved().firstOrNull()
        if (tree == null) {
            if (settings.getBoolean("chosen", false)) throw SecurityException()
            return null
        }
        val name = folderName(tree)
        settings.edit().putBoolean("chosen", true).apply()
        return name
    }

    @ReactMethod
    fun nextPage(token: Int, first: Boolean, promise: Promise) = resolve(promise) {
        if (first) {
            reader?.close()
            reader = TreeReader(token, resolver, saved().firstOrNull() ?: throw SecurityException())
        }
        val active = reader?.takeIf { it.token == token } ?: error("Обход завершён")
        active.page()
    }

    @ReactMethod
    fun cancelScan(token: Int) {
        reader?.takeIf { it.token == token }?.signal?.cancel()
        io.execute {
            if (reader?.token == token) {
                reader?.close()
                reader = null
            }
        }
    }

    @ReactMethod
    fun forget(promise: Promise) = resolve(promise) {
        saved().forEach { resolver.releasePersistableUriPermission(it, read) }
        settings.edit().remove("chosen").apply()
        null
    }

    @ReactMethod
    fun choose(promise: Promise) {
        context.runOnUiQueueThread {
            val activity = context.currentActivity
            if (activity == null || pending != null) {
                promise.reject("busy", "Выбор недоступен")
                return@runOnUiQueueThread
            }
            pending = promise
            try {
                activity.startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
                    .addFlags(read or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION), request)
            } catch (_: Exception) {
                pending = null
                promise.reject("missing", "Выбор недоступен")
            }
        }
    }

    override fun invalidate() {
        context.removeActivityEventListener(listener)
        reader?.signal?.cancel()
        io.execute { reader?.close() }
        io.shutdown()
        super.invalidate()
    }
}
