/** Два мотива электропиано, тёплый фон и короткие отклики на действия. Стерео 48 кГц. */
export function score(seconds) {
  const rate = 48000
  const audio = new Float32Array(seconds * rate * 2)
  const sine = Math.sin
  function note(at, midi, gain, pan, tail = 1.4, pad = false) {
    const phase = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12)
    const first = Math.round(at * rate)
    const end = Math.min(audio.length / 2 - first, Math.ceil(rate * tail * 6))
    for (let i = 0; i < end; i++) {
      const t = i / rate
      const x = phase * t
      const env = gain * (1 - Math.exp(-t / (pad ? 0.68 : 0.012))) * Math.exp(-t / tail)
      const sample = env
        * (sine(x + 0.24 * sine(2.001 * x) * Math.exp(-4 * t)) + 0.19 * sine(2.003 * x) + 0.12 * sine(0.997 * x))
      const index = 2 * (first + i)
      audio[index] += sample * (1 - pan)
      audio[index + 1] += sample * (1 + pan)
    }
  }
  const progression = [[38, 57, 61, 64, 66], [45, 56, 59, 61, 64], [42, 57, 61, 64, 68], [40, 56, 59, 62, 66], [
    43,
    57,
    59,
    62,
    66,
  ]]
  for (let bar = 0; bar < 20; bar++) {
    const chord = progression[bar === 19 ? 0 : bar % 5]
    const at = bar * 4
    note(at, chord[0], 0.118, 0, 1.75, true)
    chord.slice(1).forEach((key, j) => note(at + 0.042 * j, key, 0.062, j % 2 ? 0.32 : -0.32, 1.7, true))
    if (bar === 16) { continue }
    const phrase = bar % 2 ? [4, 2, 3] : [1, 3, 4]
    phrase.forEach((key, j) =>
      note(at + [0.14, 1.6, 2.22][j], chord[key] + (bar % 3 === 0 ? 0 : 12), 0.102 - j * 0.017, bar % 2 ? -0.21 : 0.21)
    )
  }
  for (const t of [13.6, 17.5, 24, 24.65, 25.3, 29.6, 34.5, 42.6, 54, 63, 66, 69, 72]) {
    note(t, 81, 0.063, -0.14, 0.17)
    note(t + 0.115, [66, 69, 72].includes(t) ? 86 : 76, 0.079, 0.14, 0.32)
  }
  for (let i = 0; i < audio.length; i++) {
    const t = i / rate / 2
    audio[i] = 0.78 * Math.tanh(audio[i] * 1.6) * Math.min(1, (seconds - t) / 2.7)
  }
  return audio
}
