package com.letar.animatrona.player

import android.app.Application
import com.letar.exoplayer.sync.SyncPackage
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {
    override val reactHost: ReactHost by lazy {
        getDefaultReactHost(
            context = applicationContext,
            packageList = PackageList(this).packages.apply {
                add(FolderPackage())
                add(SyncPackage(::LocalAssOverlay, manageAudioFocus = true))
            },
            useDevSupport = false
        )
    }

    override fun onCreate() {
        super.onCreate()
        loadReactNative(this)
    }
}
