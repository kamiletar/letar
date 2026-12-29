package com.letar.animatrona.player

import android.view.KeyEvent
import com.facebook.react.ReactActivity
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {
    internal var volumeKey: ((Boolean, Long) -> Unit)? = null

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val send = volumeKey
        val up = event.keyCode == KeyEvent.KEYCODE_VOLUME_UP
        if (send == null || (!up && event.keyCode != KeyEvent.KEYCODE_VOLUME_DOWN)) {
            return super.dispatchKeyEvent(event)
        }
        // Одно отпускание — одно нажатие. Автоповтор при удержании не входит в код.
        if (event.action == KeyEvent.ACTION_UP && !event.isCanceled && event.eventTime - event.downTime < 600) {
            send(up, event.eventTime)
        }
        return true
    }

    override fun getMainComponentName() = "PlayerRoot"
    override fun createReactActivityDelegate() = DefaultReactActivityDelegate(this, mainComponentName, true)
}
