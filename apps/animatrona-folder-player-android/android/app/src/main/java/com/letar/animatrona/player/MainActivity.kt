package com.letar.animatrona.player

import com.facebook.react.ReactActivity
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {
    override fun getMainComponentName() = "PlayerRoot"
    override fun createReactActivityDelegate() = DefaultReactActivityDelegate(this, mainComponentName, true)
}
