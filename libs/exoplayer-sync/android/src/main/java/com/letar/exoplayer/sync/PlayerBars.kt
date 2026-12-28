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
            val root = window.decorView
            val safe = ViewCompat.getRootWindowInsets(root)?.getInsetsIgnoringVisibility(
                bars or WindowInsetsCompat.Type.displayCutout()
            )
            val density = root.resources.displayMetrics.density.toDouble()
            promise.resolve(safe?.let {
                Arguments.createMap().apply {
                    putDouble("top", it.top / density)
                    putDouble("bottom", it.bottom / density)
                    putDouble("left", it.left / density)
                    putDouble("right", it.right / density)
                }
            })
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
