/**
 * SyncVideoView — Native View для синхронного воспроизведения видео + внешнего аудио
 *
 * Использует ExoPlayer с MergingMediaSource для объединения видео и аудио потоков
 * в единый MediaSource, обеспечивая атомарную синхронизацию на уровне фреймов.
 */
package com.letar.exoplayer.sync

import android.content.Context
import android.media.audiofx.LoudnessEnhancer
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.AttributeSet
import android.util.Log
import android.view.MotionEvent
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.Tracks
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.video.VideoFrameMetadataListener
import androidx.media3.exoplayer.source.FilteringMediaSource
import androidx.media3.exoplayer.source.MediaSource
import androidx.media3.exoplayer.source.MergingMediaSource
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.events.RCTEventEmitter

@OptIn(UnstableApi::class)
class SyncVideoView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0,
    private val manageAudioFocus: Boolean = false
) : FrameLayout(context, attrs, defStyleAttr) {

    companion object {
        private const val TAG = "SyncVideoView"
        private const val VERSION = "0.8.1"
        private const val PROGRESS_UPDATE_INTERVAL_MS = 250L
    }

    private var exoPlayer: ExoPlayer? = null
    private val playerView: PlayerView
    private val dataSourceFactory: DefaultDataSource.Factory
    private val mainHandler = Handler(Looper.getMainLooper())

    // Источники медиа
    var subtitleFps = 0
        internal set

    fun upcomingSubtitleFrame(): SubtitleFrame? = if (isPaused) null else frameClock?.upcoming()

    internal var pendingFormat: String? = null
    // Сдвигаем только реплики без заданной позиции. Якоря внешнего ASS не меняются.
    internal fun setTextBottom(fraction: Float) {
        playerView.subtitleView?.setBottomPaddingFraction(fraction.coerceIn(0.08f, 0.6f))
    }

    internal var embeddedSubtitleId: String? = null
    internal var pendingSubtitle: String? = null
    private var subtitleLayer: SubtitleLayer? = null

    internal fun installSubtitles(factory: SubtitleFactory?) {
        if (factory == null) return
        playerView.subtitleView?.usePlayerCaptionStyle()
        val host = playerView.videoSurfaceView?.parent as? FrameLayout ?: playerView
        subtitleLayer = factory.create(this, host)
    }

    internal fun applySubtitle() {
        subtitleLayer?.setSource(pendingSubtitle, pendingFormat)
        exoPlayer?.let { selectText(it.currentTracks) }
    }

    fun subtitleError(uri: String) {
        if (uri != pendingSubtitle) return
        sendEvent("onSyncSubtitleError", Arguments.createMap().apply { putString("source", uri) })
    }

    private var frameClockEnabled = false
    private var generation = 0L
    private var frameClock: FrameClock? = null
    private var frameListener: VideoFrameMetadataListener? = null

    /** Нативная подписка действует только для этого экземпляра плеера. */
    fun setFrameClockEnabled(enabled: Boolean) {
        if (enabled == frameClockEnabled) return
        frameClockEnabled = enabled
        resetFrameClock()
    }

    fun subtitleFrame(nowNs: Long = System.nanoTime()): SubtitleFrame? {
        val clock = frameClock ?: return null
        val player = exoPlayer ?: return null
        return clock.sample(nowNs, player.currentPosition, isPaused)
    }

    private fun detachClock() {
        frameListener?.let { exoPlayer?.clearVideoFrameMetadataListener(it) }
        frameListener = null
        frameClock = null
    }

    private fun resetFrameClock() {
        detachClock()
        if (!frameClockEnabled) return
        val player = exoPlayer ?: return
        // ProgressiveMediaSource передаёт PTS в шкале периода, включая ненулевой PTS первого кадра.
        val clock = FrameClock(++generation)
        val listener = VideoFrameMetadataListener { ptsUs, releaseNs, _, _ ->
            clock.offer(ptsUs, releaseNs)
            post { if (frameClock === clock) subtitleLayer?.onFrameAvailable() }
        }
        frameClock = clock
        frameListener = listener
        player.setVideoFrameMetadataListener(listener)
    }
    private var videoUri: Uri? = null
    private var audioUri: Uri? = null

    // Состояние воспроизведения
    private var isPaused: Boolean = true
    private var volume: Float = 1.0f
    private var isMuted: Boolean = false
    private var playbackSpeed: Float = 1.0f
    private var resizeMode: String = "contain"

    // Усиление громкости (LoudnessEnhancer)
    // volumeBoost: 0 = 100%, 100 = 200%
    private var loudnessEnhancer: LoudnessEnhancer? = null
    private var volumeBoost: Int = 0

    // Progress updates
    private val progressRunnable = object : Runnable {
        override fun run() {
            emitProgress()
            mainHandler.postDelayed(this, PROGRESS_UPDATE_INTERVAL_MS)
        }
    }
    private var isProgressUpdating = false

    init {
        // Создаём PlayerView
        playerView = PlayerView(context).apply {
            useController = false // Управление из React Native
            // Отключаем перехват тачей — передаём их React Native для GestureOverlay
            // Без этого PlayerView поглощает все touch события (возвращает true в onTouchEvent)
            // См. https://github.com/google/ExoPlayer/issues/6340
            isClickable = false
            isFocusable = false
            isFocusableInTouchMode = false
            isEnabled = false  // Полностью отключаем view для touch
            layoutParams = LayoutParams(
                LayoutParams.MATCH_PARENT,
                LayoutParams.MATCH_PARENT
            )
        }
        addView(playerView)

        // Контейнер (FrameLayout) должен получать touch события для onTouchEvent()
        // isClickable = true нужен чтобы onTouchEvent вызывался
        isClickable = true
        isFocusable = false
        isFocusableInTouchMode = false

        // Data source factory для загрузки медиа
        dataSourceFactory = DefaultDataSource.Factory(context)

        Log.d(TAG, "SyncVideoView v$VERSION initialized - native tap handling")
    }

    // ==================== Touch Handling ====================

    /**
     * Обрабатываем тапы и отправляем событие в React Native.
     * Это нужно потому что Android native view перехватывает тапы
     * до того как они доходят до React Native слоя.
     */
    override fun onTouchEvent(event: MotionEvent?): Boolean {
        if (event == null) return false

        when (event.action) {
            MotionEvent.ACTION_DOWN -> {
                Log.d(TAG, "v$VERSION onTouchEvent ACTION_DOWN at (${event.x}, ${event.y})")
            }
            MotionEvent.ACTION_UP -> {
                Log.d(TAG, "v$VERSION onTouchEvent ACTION_UP - emitting onTap at (${event.x}, ${event.y})")
                emitTap(event.x, event.y)
            }
        }
        // Возвращаем true чтобы получать все события (DOWN, MOVE, UP)
        return true
    }

    /**
     * Не перехватываем touch события детей — но дети всё равно не обрабатывают.
     */
    override fun onInterceptTouchEvent(ev: MotionEvent?): Boolean {
        return false
    }

    /**
     * Переопределяем requestDisallowInterceptTouchEvent чтобы дети
     * не могли блокировать передачу событий родителю.
     */
    override fun requestDisallowInterceptTouchEvent(disallowIntercept: Boolean) {
        // Игнорируем — всегда разрешаем родителю перехватывать
    }

    /**
     * Отправка события тапа в React Native
     */
    private fun emitTap(x: Float, y: Float) {
        Log.i(TAG, "v$VERSION emitTap: sending onSyncVideoTap event to RN at ($x, $y)")
        val params = Arguments.createMap().apply {
            putDouble("x", x.toDouble())
            putDouble("y", y.toDouble())
        }
        sendEvent("onSyncVideoTap", params)
        Log.i(TAG, "v$VERSION emitTap: event sent successfully")
    }

    // ==================== Media Sources ====================

    /**
     * Установка URI видео
     */
    fun setVideoSource(uri: String?) {
        pendingVideo = uri
        applySources()
    }

    fun setAudioSource(uri: String?) {
        pendingAudio = uri
        applySources()
    }

    // RN присылает свойства в произвольном порядке. Готовим один плеер на всю транзакцию.
    internal var pendingVideo: String? = null
    internal var pendingAudio: String? = null

    internal var pendingTrack: String? = null
    private var requestedTrack: String? = null

    fun setEmbeddedTrack(id: String?) {
        pendingTrack = id
        applySources()
    }

    fun trackKey(group: Tracks.Group, index: Int): String {
        val format = group.getTrackFormat(index)
        return listOf(group.mediaTrackGroup.id, format.id, format.language, format.label, index).joinToString("|")
    }

    private fun selectEmbedded(tracks: Tracks) {
        val player = exoPlayer ?: return
        val id = requestedTrack ?: return
        for (group in tracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO }) {
            for (i in 0 until group.length) {
                if (group.isTrackSupported(i) && trackKey(group, i) == id) {
                    if (!group.isTrackSelected(i)) {
                        player.trackSelectionParameters = player.trackSelectionParameters.buildUpon()
                            .setOverrideForType(TrackSelectionOverride(group.mediaTrackGroup, i)).build()
                    }
                    return
                }
            }
        }
    }

    // В паре видео + MKA Media3 добавляет номер источника даже к Format.id.
    // Текст всегда берём из первого источника. Номер самой дорожки сохраняем.
    private fun textKey(group: Tracks.Group, index: Int): String {
        val format = group.getTrackFormat(index)
        val id = if (audioUri != null) format.id?.removePrefix("0:") else format.id
        return listOf(id, format.language, format.label, index).joinToString("|")
    }

    private fun selectText(tracks: Tracks) {
        val player = exoPlayer ?: return
        if (subtitleLayer == null || tracks.groups.isEmpty()) return
        val id = embeddedSubtitleId.takeIf { pendingSubtitle.isNullOrEmpty() }
        var target: TrackSelectionOverride? = null
        if (id != null) {
            for (group in tracks.groups.filter { it.type == C.TRACK_TYPE_TEXT }) {
                val index = (0 until group.length).firstOrNull { group.isTrackSupported(it) && textKey(group, it) == id } ?: continue
                target = TrackSelectionOverride(group.mediaTrackGroup, index)
                break
            }
        }
        val current = player.trackSelectionParameters
        val builder = current.buildUpon().clearOverridesOfType(C.TRACK_TYPE_TEXT)
            .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, target == null)
        if (target != null) builder.setOverrideForType(target)
        val next = builder.build()
        if (current != next) {
            playerView.subtitleView?.setCues(emptyList())
            player.trackSelectionParameters = next
        }
    }

    private fun trackItems(tracks: Tracks, type: Int): com.facebook.react.bridge.WritableArray {
        val items = Arguments.createArray()
        if (type != C.TRACK_TYPE_AUDIO || audioUri == null) {
            for (group in tracks.groups.filter { it.type == type }) {
                for (i in 0 until group.length) {
                    if (!group.isTrackSupported(i)) continue
                    val format = group.getTrackFormat(i)
                    items.pushMap(Arguments.createMap().apply {
                        putString("id", if (type == C.TRACK_TYPE_TEXT) textKey(group, i) else trackKey(group, i))
                        putString("language", format.language ?: "und")
                        putString("title", format.label ?: "")
                        putBoolean("selected", group.isTrackSelected(i))
                    })
                }
            }
        }
        return items
    }

    private fun emitAudioTracks(tracks: Tracks) {
        if (context !is ReactContext || videoUri?.scheme != "content" || tracks.groups.isEmpty()) return
        sendEvent("onSyncAudioTracks", Arguments.createMap().apply {
            putString("videoSource", videoUri.toString())
            putString("audioSource", audioUri?.toString())
            putArray("tracks", trackItems(tracks, C.TRACK_TYPE_AUDIO))
            putArray("subtitles", trackItems(tracks, C.TRACK_TYPE_TEXT))
        })
    }

    internal fun applySources() {
        val video = pendingVideo?.takeIf { it.isNotEmpty() }?.let(Uri::parse)
        val audio = pendingAudio?.takeIf { it.isNotEmpty() }?.let(Uri::parse)
        val track = if (video?.scheme == "content" && audio == null) pendingTrack else null
        val changed = requestedTrack != track
        requestedTrack = track
        if (video == videoUri && audio == audioUri) {
            if (changed) exoPlayer?.let { selectEmbedded(it.currentTracks) }
            return
        }
        val sameVideo = video == videoUri
        videoUri = video
        audioUri = audio
        if (video == null) {
            releasePlayer()
            return
        }
        val current = exoPlayer
        if (sameVideo && video.scheme == "content" && current != null) {
            // Оставляем поверхность и последний кадр до готовности новой озвучки.
            // Начальную позицию передаём сразу, чтобы не показать начало серии.
            playerView.setKeepContentOnPlayerReset(true)
            current.setMediaSource(buildMediaSource(video), current.currentPosition)
            current.trackSelectionParameters = current.trackSelectionParameters.buildUpon()
                .clearOverridesOfType(C.TRACK_TYPE_AUDIO).build()
            resetFrameClock()
            current.prepare()
            if (!isPaused) startProgressUpdates()
            return
        }
        val position = if (sameVideo) current?.currentPosition ?: 0L else 0L
        preparePlayer()
        if (position > 0) exoPlayer?.seekTo(position)
    }

    /**
     * Пауза/воспроизведение
     */
    private val interruption = PlaybackInterruption {
        val time = exoPlayer?.currentPosition ?: 0L
        setPaused(true)
        sendEvent("onSyncInterrupted", Arguments.createMap().apply {
            putDouble("currentTime", time / 1000.0)
        })
    }

    fun setPaused(paused: Boolean) {
        interruption.setPlaying(!paused)
        if (paused && !isPaused) subtitleFrame()
        isPaused = paused
        exoPlayer?.playWhenReady = !paused

        if (!isPaused && !isProgressUpdating) {
            startProgressUpdates()
        } else if (isPaused) {
            stopProgressUpdates()
        }
    }

    /**
     * Установка громкости (0.0 - 1.0)
     */
    fun setVolume(vol: Float) {
        volume = vol.coerceIn(0f, 1f)
        updateVolume()
    }

    /**
     * Отключение звука
     */
    fun setMuted(muted: Boolean) {
        isMuted = muted
        updateVolume()
    }

    /**
     * Усиление громкости выше 100%
     * @param boost значение от 0 до 100 (0 = 100%, 100 = 200%)
     */
    fun setVolumeBoost(boost: Int) {
        volumeBoost = boost.coerceIn(0, 100)
        updateLoudnessEnhancer()
    }

    /**
     * Скорость воспроизведения (0.25x - 4.0x)
     */
    fun setPlaybackRate(rate: Float) {
        playbackSpeed = rate.coerceIn(0.25f, 4.0f)
        exoPlayer?.setPlaybackSpeed(playbackSpeed)
        resetFrameClock()
        Log.d(TAG, "setPlaybackRate: $playbackSpeed")
    }

    /**
     * Режим масштабирования видео
     */
    fun setResizeMode(mode: String) {
        Log.i(TAG, "setResizeMode: $mode")
        resizeMode = mode
        val newMode = when (mode) {
            "cover" -> AspectRatioFrameLayout.RESIZE_MODE_ZOOM
            "stretch" -> AspectRatioFrameLayout.RESIZE_MODE_FILL
            else -> AspectRatioFrameLayout.RESIZE_MODE_FIT // contain
        }
        Log.i(TAG, "Setting playerView.resizeMode to: $newMode (FIT=0, FIXED_WIDTH=1, FIXED_HEIGHT=2, FILL=3, ZOOM=4)")
        playerView.resizeMode = newMode
    }

    /**
     * Seek на указанную позицию (в секундах)
     */
    fun seek(positionSeconds: Float) {
        val positionMs = (positionSeconds * 1000).toLong()
        exoPlayer?.seekTo(positionMs)
        resetFrameClock()

        // Emit seek event
        emitSeek(positionSeconds)
    }

    /**
     * Начать воспроизведение (команда из JS)
     */
    fun play() {
        setPaused(false)
    }

    /**
     * Приостановить воспроизведение (команда из JS)
     */
    fun pause() {
        setPaused(true)
    }

    /**
     * Подготовка плеера с MergingMediaSource
     */
    private fun preparePlayer() {
        val video = videoUri
        if (video == null) {
            Log.w(TAG, "preparePlayer: videoUri is null, aborting")
            return
        }

        Log.i(TAG, "preparePlayer: externalAudio=${audioUri != null}, isPaused=$isPaused")

        playerView.setKeepContentOnPlayerReset(false)
        // Освобождаем старый плеер
        releasePlayer()

        // Создаём ExoPlayer
        exoPlayer = ExoPlayer.Builder(context)
            .apply {
                if (manageAudioFocus) {
                    setAudioAttributes(androidx.media3.common.AudioAttributes.DEFAULT, true)
                    setHandleAudioBecomingNoisy(true)
                }
            }
            .build()
            .apply {
                // Слушатель событий
                addListener(playerListener)
                if (manageAudioFocus) addListener(interruption)
                if (subtitleLayer != null) {
                    trackSelectionParameters = trackSelectionParameters.buildUpon()
                        .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build()
                }

                // Настройки
                playWhenReady = !isPaused
            }

        // Привязываем к PlayerView
        playerView.player = exoPlayer

        // Создаём MediaSource
        val mediaSource = buildMediaSource(video)
        exoPlayer?.setMediaSource(mediaSource)
        resetFrameClock()
        exoPlayer?.prepare()

        // Применяем настройки
        updateVolume()
        setResizeMode(resizeMode)
        exoPlayer?.setPlaybackSpeed(playbackSpeed)

        if (!isPaused) {
            startProgressUpdates()
        }
    }

    /**
     * Создание MergingMediaSource для видео + аудио
     */
    private fun buildMediaSource(videoUri: Uri): MediaSource {
        val videoSource = ProgressiveMediaSource.Factory(dataSourceFactory)
            .createMediaSource(MediaItem.fromUri(videoUri))

        val audio = audioUri
        if (audio == null) {
            Log.d(TAG, "No external audio, using video audio track")
            return videoSource
        }

        Log.d(TAG, "Creating MergingMediaSource with external audio")

        val audioSource = ProgressiveMediaSource.Factory(dataSourceFactory)
            .createMediaSource(MediaItem.fromUri(audio))

        // Для пары SAF выбираем только внешний звук. Длина задаётся видеорядом:
        // после конца короткого MKA последние кадры идут в тишине.
        if (videoUri.scheme == "content" && audio.scheme == "content") {
            return MergingMediaSource(
                /* adjustPeriodTimeOffsets= */ true,
                /* clipDurations= */ false,
                FilteringMediaSource(videoSource, setOf(C.TRACK_TYPE_VIDEO, C.TRACK_TYPE_TEXT)),
                FilteringMediaSource(audioSource, C.TRACK_TYPE_AUDIO)
            )
        }

        // MergingMediaSource объединяет потоки:
        // - adjustPeriodTimeOffsets: true — выравнивает таймстемпы
        // - clipDurations: true — обрезает по короткому потоку
        return MergingMediaSource(
            /* adjustPeriodTimeOffsets= */ true,
            /* clipDurations= */ true,
            videoSource,
            audioSource
        )
    }

    /**
     * Обновление громкости с учётом mute
     */
    private fun updateVolume() {
        exoPlayer?.volume = if (isMuted) 0f else volume
    }

    /**
     * Обновление LoudnessEnhancer для усиления громкости
     * Формула: +6dB = удвоение громкости (200%)
     * 600 mB (милибел) = +6 dB
     */
    private fun updateLoudnessEnhancer() {
        val player = exoPlayer ?: return
        val audioSessionId = player.audioSessionId

        if (audioSessionId == 0) {
            Log.w(TAG, "updateLoudnessEnhancer: audioSessionId is 0, skipping")
            return
        }

        try {
            // Создаём LoudnessEnhancer если ещё не создан
            if (loudnessEnhancer == null) {
                loudnessEnhancer = LoudnessEnhancer(audioSessionId)
                Log.i(TAG, "LoudnessEnhancer created for audioSessionId=$audioSessionId")
            }

            // Рассчитываем gain в милибелах
            // volumeBoost: 0 = 0mB (100%), 100 = 600mB (200%)
            val targetGainMb = (volumeBoost * 6).toInt() // 0-600 mB
            loudnessEnhancer?.setTargetGain(targetGainMb)
            loudnessEnhancer?.enabled = volumeBoost > 0

            Log.i(TAG, "LoudnessEnhancer: boost=$volumeBoost%, gain=${targetGainMb}mB, enabled=${volumeBoost > 0}")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to setup LoudnessEnhancer", e)
        }
    }

    /**
     * Освобождение LoudnessEnhancer
     */
    private fun releaseLoudnessEnhancer() {
        loudnessEnhancer?.release()
        loudnessEnhancer = null
    }

    /**
     * Слушатель событий плеера
     */
    private val playerListener = object : Player.Listener {
        override fun onIsPlayingChanged(isPlaying: Boolean) {
            if (manageAudioFocus) keepScreenOn = isPlaying
        }

        override fun onPlaybackStateChanged(state: Int) {
            val stateName = when (state) {
                Player.STATE_IDLE -> "IDLE"
                Player.STATE_BUFFERING -> "BUFFERING"
                Player.STATE_READY -> "READY"
                Player.STATE_ENDED -> "ENDED"
                else -> "UNKNOWN($state)"
            }
            Log.i(TAG, "onPlaybackStateChanged: $stateName")

            when (state) {
                Player.STATE_READY -> {
                    val player = exoPlayer
                    if (player != null) {
                        Log.i(TAG, "Player ready: duration=${player.duration}ms, " +
                            "size=${player.videoSize.width}x${player.videoSize.height}, " +
                            "playWhenReady=${player.playWhenReady}")
                    }
                    // Инициализируем LoudnessEnhancer когда audioSessionId доступен
                    updateLoudnessEnhancer()
                    emitLoad()
                }
                Player.STATE_ENDED -> {
                    Log.i(TAG, "Конец, мс: ${exoPlayer?.currentPosition}")
                    emitEnd()
                    stopProgressUpdates()
                }
                Player.STATE_IDLE -> {
                    Log.w(TAG, "Player is IDLE - media not loaded")
                }
            }
        }

        override fun onPlayerError(error: PlaybackException) {
            Log.e(TAG, "Player error: code=${error.errorCode}")
            emitError(error.errorCode.toString(), error.message ?: "Unknown error")
        }

        override fun onVideoSizeChanged(videoSize: androidx.media3.common.VideoSize) {
            // React Native задаёт внешние размеры и может пропустить requestLayout от Media3.
            playerView.post {
                if (width > 0 && height > 0 && isAttachedToWindow) {
                    playerView.measure(
                        MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
                        MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
                    )
                    playerView.layout(0, 0, width, height)
                }
            }
            Log.i(TAG, "Video size changed: ${videoSize.width}x${videoSize.height}")
        }

        override fun onTracksChanged(tracks: androidx.media3.common.Tracks) {
            selectEmbedded(tracks)
            selectText(tracks)
            emitAudioTracks(tracks)
            val selected = tracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO && it.isSelected }
            Log.i(TAG, "Аудиогрупп: ${selected.size}, внешний источник: ${audioUri != null}")
        }

        override fun onRenderedFirstFrame() {
            Log.i(TAG, "First frame rendered!")
        }
    }

    // ==================== Events ====================

    /**
     * Отправка события в React Native
     */
    private fun sendEvent(eventName: String, params: WritableMap) {
        val reactContext = context as? ReactContext ?: return
        reactContext
            .getJSModule(RCTEventEmitter::class.java)
            .receiveEvent(id, eventName, params)
    }

    private fun emitLoad() {
        val player = exoPlayer ?: return
        val params = Arguments.createMap().apply {
            putDouble("duration", player.duration / 1000.0)
            putInt("naturalWidth", player.videoSize.width)
            putInt("naturalHeight", player.videoSize.height)
        }
        sendEvent("onSyncVideoLoad", params)
    }

    private fun emitProgress() {
        val player = exoPlayer ?: return
        val params = Arguments.createMap().apply {
            putDouble("currentTime", player.currentPosition / 1000.0)
            putDouble("playableDuration", player.bufferedPosition / 1000.0)
        }
        sendEvent("onSyncVideoProgress", params)
    }

    private fun emitError(code: String, message: String) {
        val params = Arguments.createMap().apply {
            if (videoUri?.scheme == "content") {
                putString("videoSource", videoUri.toString())
                putString("audioSource", audioUri?.toString())
            }
            putString("code", code)
            putString("message", message)
        }
        sendEvent("onSyncVideoError", params)
    }

    private fun emitEnd() {
        val params = Arguments.createMap()
        sendEvent("onSyncVideoEnd", params)
    }

    private fun emitSeek(seekTime: Float) {
        val player = exoPlayer ?: return
        val params = Arguments.createMap().apply {
            putDouble("currentTime", player.currentPosition / 1000.0)
            putDouble("seekTime", seekTime.toDouble())
        }
        sendEvent("onSyncVideoSeek", params)
    }

    // ==================== Progress Updates ====================

    private fun startProgressUpdates() {
        if (isProgressUpdating) return
        isProgressUpdating = true
        mainHandler.post(progressRunnable)
    }

    private fun stopProgressUpdates() {
        isProgressUpdating = false
        mainHandler.removeCallbacks(progressRunnable)
    }

    // ==================== Lifecycle ====================

    private fun releasePlayer() {
        if (manageAudioFocus) keepScreenOn = false
        subtitleLayer?.setSource(null)
        detachClock()
        stopProgressUpdates()
        releaseLoudnessEnhancer()
        exoPlayer?.apply {
            removeListener(playerListener)
            if (manageAudioFocus) removeListener(interruption)
            stop()
            release()
        }
        exoPlayer = null
        playerView.player = null
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (manageAudioFocus) (context as? ReactContext)?.addLifecycleEventListener(interruption)
    }

    override fun onDetachedFromWindow() {
        if (manageAudioFocus) (context as? ReactContext)?.removeLifecycleEventListener(interruption)
        super.onDetachedFromWindow()
        releasePlayer()
    }

    /**
     * Освобождение ресурсов (вызывается из ViewManager)
     */
    fun release() {
        releasePlayer()
    }
}
