/**
 * SyncPackage — React Native Package для регистрации SyncVideoView
 */
package com.letar.exoplayer.sync

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

fun interface SubtitleLayer {
    fun setSource(uri: String?)
    fun setSource(uri: String?, format: String?) = setSource(uri)
    fun onFrameAvailable() {}
}

fun interface SubtitleFactory {
    fun create(view: SyncVideoView, host: android.widget.FrameLayout): SubtitleLayer
}

class SyncPackage @JvmOverloads constructor(
    private val subtitles: SubtitleFactory? = null,
    private val manageAudioFocus: Boolean = false
) : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(PlayerBars(reactContext), PlayerLevels(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return listOf(SyncVideoViewManager(subtitles, manageAudioFocus))
    }
}
