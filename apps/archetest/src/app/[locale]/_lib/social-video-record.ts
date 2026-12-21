import { albumWidth as width, layouts } from './social-album'
import { type VideoFrames, videoMoment, videoTimeline } from './social-video'

const height = layouts.story.height

function layer(columns = 1, canvas = document.createElement('canvas')) {
  canvas.width = columns * width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) { throw new Error() }
  return ctx
}

// Своя партия для «Горизонта». Синтезируем из синусоид без сэмплов и без вывода на динамики.
function score(audio: AudioContext, output: AudioNode, duration: number) {
  const chords = [[50, 57, 64, 66], [45, 57, 61, 64], [47, 54, 62, 69], [43, 55, 59, 66]]
  const origin = audio.currentTime
  for (let bar = 0; bar * 4 < duration; bar++) {
    chords[bar % chords.length].forEach((note, i) => {
      const offset = bar * 4 + [0, 0.18, 0.68, 1.9][i]
      const length = Math.min(duration - offset, i < 2 ? 5.8 : 3.8)
      if (length < 0.6) { return }
      const start = origin + offset
      const wave = audio.createOscillator()
      const envelope = audio.createGain()
      wave.frequency.value = 440 * Math.pow(2, (note - 69) / 12)
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(i < 2 ? 0.085 : 0.055, start + Math.min(length / 3, i < 2 ? 0.85 : 0.12))
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + length)
      wave.connect(envelope).connect(output)
      wave.start(start)
      wave.stop(start + length)
    })
  }
}

function recorderFor(stream: MediaStream, music: boolean) {
  const types = [
    'video/mp4;codecs=avc1.42E028' + (music ? ',mp4a.40.2' : ''),
    'video/mp4',
    'video/webm;codecs=vp8' + (music ? ',opus' : ''),
    'video/webm',
  ]
  for (const mimeType of types) {
    if (!MediaRecorder.isTypeSupported(mimeType)) { continue }
    try {
      return new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 })
    } catch {
      // Некоторые браузеры поддерживают контейнер, но отвергают конкретную пару дорожек.
    }
  }
  throw new Error()
}

export async function recordVideo(
  canvas: HTMLCanvasElement,
  frames: VideoFrames,
  motion: boolean,
  music: boolean,
  signal: AbortSignal,
  progress: (elapsed: number) => void,
) {
  const scenes = videoTimeline(frames)
  const duration = scenes[scenes.length - 1].end
  const audio = music ? new AudioContext() : undefined
  let stream: MediaStream | undefined
  let recorder: MediaRecorder | undefined
  let request = 0
  const abort = () => {
    if (recorder?.state === 'recording') { recorder.stop() }
    cancelAnimationFrame(request)
    stream?.getTracks().forEach((track) => track.stop())
    if (audio && audio.state !== 'closed') { void audio.close() }
  }
  signal.addEventListener('abort', abort, { once: true })
  try {
    const [{ drawCaption, loadAlbumAssets, panorama }] = await Promise.all([
      import('./social-album-render'),
      audio?.resume(),
    ])
    signal.throwIfAborted()
    const mark = await loadAlbumAssets()
    signal.throwIfAborted()
    const backdrop = layer(motion ? 2 : 1)
    panorama(backdrop, 0, 'story')
    if (motion) {
      backdrop.translate(width, 0)
      panorama(backdrop, width, 'story')
    }
    const words = layer()
    const output = layer(1, canvas)
    let active = -1
    function paint(seconds: number) {
      const { index, opacity, offset } = videoMoment(scenes, seconds, motion)
      if (active !== index) {
        words.clearRect(0, 0, width, height)
        drawCaption(words, mark, scenes[index].frame, scenes.length, 'story', 184)
        active = index
      }
      output.drawImage(backdrop.canvas, -Math.min(offset, width), 0)
      output.globalAlpha = opacity
      output.drawImage(words.canvas, 0, 0)
      output.globalAlpha = 1
    }
    paint(0)
    stream = output.canvas.captureStream(24)
    const destination = audio?.createMediaStreamDestination()
    if (destination) { stream.addTrack(destination.stream.getAudioTracks()[0]) }
    const writer = recorderFor(stream, music)
    recorder = writer
    const chunks: Blob[] = []
    return await new Promise<Blob>((resolve, reject) => {
      let finished = false
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      for (const layer of [backdrop, words, output]) {
        layer.canvas.addEventListener('contextlost', () => reject(new Error()), { signal })
      }
      writer.ondataavailable = ({ data }) => {
        if (data.size) { chunks.push(data) }
      }
      writer.onerror = () => reject(new Error())
      writer.onstop = () => {
        if (!finished || !chunks.length) {
          reject(new Error())
          return
        }
        resolve(new Blob(chunks, { type: writer.mimeType.split(';')[0] }))
      }
      writer.start()
      if (audio && destination) { score(audio, destination, duration) }
      const start = performance.now()
      let previous = -1
      function tick() {
        try {
          const seconds = (performance.now() - start) / 1000
          // При зависании вкладки не отдаём файл с пропущенными репликами.
          if (seconds - previous > 1.5) { throw new Error() }
          if (seconds - previous >= 1 / 30) {
            paint(seconds)
            if (Math.floor(seconds) !== Math.floor(previous)) { progress(Math.floor(seconds)) }
            previous = seconds
          }
          if (seconds < duration) {
            request = requestAnimationFrame(tick)
            return
          }
          finished = true
          writer.stop()
        } catch (error) {
          reject(error)
        }
      }
      tick()
    })
  } finally {
    signal.removeEventListener('abort', abort)
    abort()
  }
}
