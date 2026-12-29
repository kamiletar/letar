package com.letar.exoplayer.sync

import android.graphics.Color
import android.os.Build
import android.view.Window
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.bridge.*

/** Видео всегда под панелями Android. Только кнопкам нужен безопасный отступ. */
@Suppress("DEPRECATION")
internal class PlayerBars(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "AnimatronaBars"

    private class State(val window: Window) {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        val behavior = controller.systemBarsBehavior
        val status = window.statusBarColor
        val navigation = window.navigationBarColor
        val darkStatus = controller.isAppearanceLightStatusBars
        val darkNav = controller.isAppearanceLightNavigationBars
        val contrast = Build.VERSION.SDK_INT >= 29 && window.isNavigationBarContrastEnforced

        init {
            WindowCompat.setDecorFitsSystemWindows(window, false)
            window.statusBarColor = Color.TRANSPARENT
            window.navigationBarColor = Color.TRANSPARENT
            if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
            controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.isAppearanceLightStatusBars = false
            controller.isAppearanceLightNavigationBars = false
        }

        fun restore() {
            controller.show(WindowInsetsCompat.Type.systemBars())
            controller.systemBarsBehavior = behavior
            controller.isAppearanceLightStatusBars = darkStatus
            controller.isAppearanceLightNavigationBars = darkNav
            window.statusBarColor = status
            window.navigationBarColor = navigation
            if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = contrast
            if (Build.VERSION.SDK_INT < 35) WindowCompat.setDecorFitsSystemWindows(window, true)
        }
    }

    private var state: State? = null

    @ReactMethod
    fun display(visible: Boolean, promise: Promise) {
        context.runOnUiQueueThread {
            val window = context.currentActivity?.window
            if (window == null) {
                promise.resolve(null)
                return@runOnUiQueueThread
            }
            val current = state?.takeIf { it.window === window } ?: State(window).also { state = it }
            val bars = WindowInsetsCompat.Type.systemBars()
            if (visible) current.controller.show(bars) else current.controller.hide(bars)
            promise.resolve(insets(window))
        }
    }

    /** Библиотека и диалоги только читают отступы, не меняя видимость панелей. */
    @ReactMethod
    fun measureInsets(promise: Promise) {
        context.runOnUiQueueThread {
            promise.resolve(context.currentActivity?.window?.let { insets(it) })
        }
    }

    private fun insets(window: Window): WritableMap? {
        val root = window.decorView
        val safe = ViewCompat.getRootWindowInsets(root)?.getInsetsIgnoringVisibility(
            WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
        ) ?: return null
        val density = root.resources.displayMetrics.density.toDouble()
        return Arguments.createMap().apply {
            putDouble("top", safe.top / density)
            putDouble("bottom", safe.bottom / density)
            putDouble("left", safe.left / density)
            putDouble("right", safe.right / density)
        }
    }

    @ReactMethod
    fun restore() {
        context.runOnUiQueueThread {
            state?.restore()
            state = null
        }
    }

    override fun invalidate() {
        restore()
        super.invalidate()
    }
}
