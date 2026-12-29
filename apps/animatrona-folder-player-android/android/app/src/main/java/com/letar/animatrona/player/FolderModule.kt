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
    override fun createNativeModules(reactContext: ReactApplicationContext) =
        listOf(FolderModule(reactContext), PlaybackKeys(reactContext))
    override fun createViewManagers(reactContext: ReactApplicationContext) = emptyList<ViewManager<*, *>>()
}

/** История разрешённых деревьев. Обход читает только метаданные документов. */
class FolderModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val resolver = context.contentResolver
    private val previews = PreviewModule(resolver)

    @ReactMethod
    fun preview(path: String, token: Int, promise: Promise) = previews.request(path, token, promise)

    @ReactMethod
    fun cancelPreview(token: Int) = previews.cancel(token)

    private val segments = Segments(resolver)

    @ReactMethod
    fun chapters(path: String, promise: Promise) = segments.chapters(path, promise)

    @ReactMethod
    fun detectSegment(path: String, reference: String, intro: Boolean, duration: Double, promise: Promise) =
        segments.detect(path, reference, intro, duration, promise)

    @ReactMethod
    fun cancelSegments() = segments.cancel()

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
            if (resultCode == FolderPickerActivity.DENIED) return promise.reject("denied", "Нет доступа")
            if (resultCode != Activity.RESULT_OK) return promise.resolve(null)
            val uri = data?.getStringExtra(FolderPickerActivity.TREE)?.let(Uri::parse)
                ?: return promise.reject("denied", "Нет доступа")
            val fresh = data.getBooleanExtra(FolderPickerActivity.NEW_GRANT, false)
            resolve(promise) {
                if (uri !in saved()) throw SecurityException()
                val name = try {
                    folderName(uri)
                } catch (e: Exception) {
                    if (fresh) resolver.releasePersistableUriPermission(uri, read)
                    throw e
                }
                activate(uri, name)
                name
            }
        }
    }

    init { context.addActivityEventListener(listener) }

    override fun getName() = "SeasonFolder"

    private fun saved() = resolver.persistedUriPermissions
        .filter { it.isReadPermission && Docs.isTreeUri(it.uri) }
        .sortedByDescending { it.persistedTime }.map { it.uri }

    // Все операции сериализованы на io. Токен защищает от записи из закрытого сеанса.
    private var generation = 0
    private var revision = 0

    private fun active(): Uri? {
        val key = settings.getString("active", null) ?: return saved().firstOrNull()
        return key.takeIf { it.isNotEmpty() }?.let(Uri::parse)
    }

    private fun activate(tree: Uri, name: String) {
        previews.clear()
        segments.clear()
        SeasonFonts.clear()
        generation++
        settings.edit().putString("active", tree.toString()).putBoolean("chosen", true)
            .putLong("time:$tree", System.currentTimeMillis()).putString("name:$tree", name).apply()
    }

    private fun remove(tree: Uri) {
        if (tree in saved()) resolver.releasePersistableUriPermission(tree, read)
        val edit = settings.edit().remove("time:$tree").remove("name:$tree").remove("state:$tree")
        if (active() == tree) edit.putString("active", "").remove("chosen")
        edit.apply()
    }

    @ReactMethod
    fun openRecent(key: String, promise: Promise) = resolve(promise) {
        val tree = saved().firstOrNull { it.toString() == key } ?: throw SecurityException()
        val name = folderName(tree)
        activate(tree, name)
        name
    }

    @ReactMethod
    fun history(limit: Int, age: Double, promise: Promise) = resolve(promise) {
        val tree = active()
        val now = System.currentTimeMillis()
        val recent = Arguments.createArray()
        val known = settings.all.keys.filter { it.startsWith("time:") }
            .map { Uri.parse(it.removePrefix("time:")) }.filter { it != tree }
            .sortedByDescending { settings.getLong("time:$it", 0) }
        known.forEachIndexed { index, uri ->
            if (index >= limit - (if (tree == null) 0 else 1) || now - settings.getLong("time:$uri", 0) >= age) {
                remove(uri)
            } else {
                recent.pushMap(Arguments.createMap().apply {
                    putString("tree", uri.toString())
                    putString("name", settings.getString("name:$uri", "Папка"))
                })
            }
        }
        revision = 0
        generation++
        Arguments.createMap().apply {
            putArray("recent", recent)
            putInt("token", generation)
            putString("tree", tree?.toString())
            putString("raw", settings.getString("state:$tree", ""))
        }
    }

    @ReactMethod
    fun saveHistory(token: Int, sequence: Int, raw: String, promise: Promise) = resolve(promise) {
        if (token != generation || sequence <= revision) return@resolve false
        val tree = active() ?: return@resolve false
        if (tree !in saved()) throw SecurityException()
        check(settings.edit().putString("state:$tree", raw).commit())
        revision = sequence
        true
    }

    @ReactMethod
    fun clearHistory(promise: Promise) = resolve(promise) {
        previews.clear()
        segments.clear()
        SeasonFonts.clear()
        SeasonFonts.clean(context)
        generation++
        saved().forEach { resolver.releasePersistableUriPermission(it, read) }
        check(settings.edit().clear().commit())
        null
    }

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

    // Проверка после сворачивания не меняет токен истории, шрифты или индекс файлов.
    @ReactMethod
    fun checkAccess(promise: Promise) = resolve(promise) {
        folderName(active() ?: throw SecurityException())
    }

    @ReactMethod
    fun restore(promise: Promise) = resolve(promise) { restoreName() }

    private fun restoreName(): String? {
        val tree = active()
        if (tree == null) {
            if (settings.getBoolean("chosen", false)) throw SecurityException()
            return null
        }
        val name = folderName(tree)
        activate(tree, name)
        return name
    }

    @ReactMethod
    fun nextPage(token: Int, first: Boolean, promise: Promise) = resolve(promise) {
        if (first) {
            previews.clear()
            segments.clear()
            SeasonFonts.clear()
            SeasonFonts.clean(context)
            reader?.close()
            reader = TreeReader(token, resolver, active() ?: throw SecurityException())
        }
        val active = reader?.takeIf { it.token == token } ?: error("Обход завершён")
        active.page()
    }

    @ReactMethod
    fun setSeasonFonts(token: Int, groups: ReadableArray, promise: Promise) = resolve(promise) {
        if (reader?.token == token && reader?.signal?.isCanceled == false) SeasonFonts.replace(groups)
        null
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
        previews.clear()
        segments.clear()
        SeasonFonts.clear()
        SeasonFonts.clean(context)
        generation++
        active()?.let { remove(it) }
        settings.edit().putString("active", "").remove("chosen").apply()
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
                activity.startActivityForResult(Intent(activity, FolderPickerActivity::class.java), request)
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
        previews.close()
        segments.close()
        io.shutdown()
        super.invalidate()
    }
}
