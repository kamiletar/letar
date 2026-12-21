/** Функция исполняется в изолированной странице Chromium. Время в секундах, холст 1080 × 1920. */
export async function compose({ images, fonts, story }) {
  const canvas = document.querySelector('canvas')
  const c = canvas.getContext('2d', { alpha: false })
  const styles = getComputedStyle(canvas)
  const color = (token) => styles.getPropertyValue('--hz-' + token).trim()
  const [night, panel, ink, muted, action, ilia, mira] = ['page', 'panel', 'ink', 'muted', 'action', 'self', 'peer']
    .map(color)
  canvas.dataset.horizon = 'paper'
  const paper = color('page')
  const card = color('panel')
  canvas.dataset.horizon = 'night'
  const art = {}
  await Promise.all(
    Object.entries(images).map(async ([name, url]) => {
      const image = new Image()
      image.src = url
      await image.decode()
      art[name] = image
    }),
  )
  for (const [i, name] of ['Book', 'Body'].entries()) {
    const font = new FontFace(name, 'url(' + fonts[i] + ')', { weight: '400 700' })
    document.fonts.add(await font.load())
  }
  const clamp = (x) => Math.min(1, Math.max(0, x))
  function ease(x) {
    const v = clamp(x)
    return v * v * (3 - 2 * v)
  }
  function group(alpha, dy, draw) {
    c.save()
    c.globalAlpha *= clamp(alpha)
    c.translate(0, dy)
    draw()
    c.restore()
  }
  function text(
    words,
    y,
    size,
    fill = ink,
    book = false,
    x = 540,
    align = 'center',
    weight = book ? 600 : 500,
    width = 940,
  ) {
    c.textBaseline = 'middle'
    c.textAlign = align
    c.fillStyle = fill
    const lines = words.split('\n')
    c.font = weight + ' ' + size + 'px ' + (book ? 'Book' : 'Body')
    const longest = Math.max(...lines.map((line) => c.measureText(line).width))
    const actual = Math.min(size, size * width / longest)
    c.font = weight + ' ' + actual + 'px ' + (book ? 'Book' : 'Body')
    lines.forEach((line, i) => c.fillText(line, x, y + i * actual * (book ? 1.02 : 1.36)))
  }
  function line(x, y, end, fill) {
    c.strokeStyle = fill
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(end, y)
    c.stroke()
  }
  function dot(x, y, r, fill, diamond = false) {
    c.fillStyle = fill
    c.beginPath()
    if (diamond) {
      c.moveTo(x - r * 1.25, y)
      c.lineTo(x, y - r * 1.25)
      c.lineTo(x + r * 1.25, y)
      c.lineTo(x, y + r * 1.25)
    } else { c.arc(x, y, r, 0, Math.PI * 2) }
    c.fill()
  }
  function voice(name, y) {
    const first = name === 'Илья'
    const fill = first ? ilia : mira
    dot(95, y, 13, fill, !first)
    if (!first) { c.setLineDash([16, 12]) }
    line(122, y, 227, fill)
    c.setLineDash([])
    text(name, y, 54, fill, false, 250, 'left', 600)
  }
  function sky(t) {
    c.fillStyle = night
    c.fillRect(0, 0, 1080, 1920)
    const g = c.createRadialGradient(520, 980, 30, 520, 980, 1150)
    g.addColorStop(0, panel)
    g.addColorStop(0.9, night)
    c.fillStyle = g
    c.fillRect(0, 0, 1080, 1920)
    for (let i = 1; i <= 110; i++) {
      c.globalAlpha = 0.24 + Math.sin(t * 0.85 + i) * 0.17
      dot((i * i * 137.31 + t * 2) % 1080, (i * 514.78) % 1920, i % 3 ? 1.3 : 2.2, i % 2 ? action : muted)
    }
    c.globalAlpha = 1
    for (const sign of [-1, 1]) {
      c.beginPath()
      c.ellipse(540, 960, 964, 932, sign * (0.34 + t * 0.018), 0, Math.PI * 2)
      c.lineWidth = 2
      c.strokeStyle = (sign === 1 ? action : ilia) + '35'
      c.stroke()
      const theta = sign * (0.34 + t * 0.018)
      const a = 1.57 + sign * 0.32 * Math.sin(t * 0.42)
      const x = 964 * Math.cos(a)
      const y = 932 * Math.sin(a)
      dot(
        540 + x * Math.cos(theta) - y * Math.sin(theta),
        960 + x * Math.sin(theta) + y * Math.cos(theta),
        7,
        sign > 0 ? mira : ilia,
        sign > 0,
      )
    }
  }
  // Панорама без растяжения. Лица разведены в начале и сходятся в заключительном кадре.
  function panorama(focus, width, y) {
    const h = width * art.pair.height / art.pair.width
    c.drawImage(art.pair, 540 - width * focus, y, width, h)
    const fade = c.createLinearGradient(0, y, 0, y + h)
    fade.addColorStop(0, night)
    fade.addColorStop(0.18, night + '00')
    fade.addColorStop(0.77, night + '00')
    fade.addColorStop(1, night)
    c.fillStyle = fade
    c.fillRect(0, y - 1, 1080, h + 2)
  }
  // Кадрируем под один вопрос. Все координаты от исходного PNG при 4×.
  function plate(name, center, top = 0, bottom = art[name].height, width = 920, margin = 38) {
    const img = art[name]
    const height = (bottom - top) * width / img.width
    const y = center - height / 2
    c.fillStyle = name === 'reader' ? paper : card
    c.beginPath()
    c.roundRect((1080 - width) / 2 - margin, y - margin, width + margin * 2, height + margin * 2, 48)
    c.fill()
    c.drawImage(img, 0, top, img.width, bottom - top, (1080 - width) / 2, y, width, height)
  }
  function tap(at, x, y) {
    if (at < 0 || at > 0.6) { return }
    c.strokeStyle = night
    c.lineWidth = 5
    group(1 - at / 0.6, 0, () => {
      dot(x, y, 23, ink)
      c.beginPath()
      c.arc(x, y, 27 + at * 105, 0, Math.PI * 2)
      c.stroke()
    })
  }
  const headings = [
    '',
    '',
    'После теста',
    'Подсказка',
    'Почему эта фраза?',
    'Своими словами',
    'Одна строка',
    'Перед отправкой',
    'Только для Ильи',
    'Как нам вместе',
    'Правило паузы',
    'Выбор каждого',
  ]
  function demo(t, index, elapsed, caption) {
    const incoming = ease(elapsed / 0.48)
    group(incoming, 30 * (1 - incoming), () => {
      if (index === 2) { c.drawImage(art.logo, 356, 92, 368, 368 * 44 / 180) }
      else { text(story[index][1].toUpperCase(), 144, 39, action, false, 540, 'center', 600) }
      text(headings[index], 273, 110, ink, true)
      text(caption, 1545, 55)
    })
    const zoom = 1 + 0.018 * elapsed / 6
    c.save()
    c.translate(540, 925 + 65 * (1 - incoming))
    c.scale(zoom, zoom)
    c.translate(-540, -925)
    switch (index) {
      case 2:
        plate('start', 915, 0, 1712, 764, 0)
        tap(t - 13.52, 653, 1250)
        break
      case 3:
        plate('draft', 926, 0, 1180)
        tap(t - 17.45, 477, 1309)
        break
      case 4:
        plate('basis', 926, 946, 1625)
        break
      case 5:
        plate(t < 24.65 ? 'edit-11' : t < 25.3 ? 'edit-31' : 'edit-52', 915, 0, 1054)
        tap(t - 29.5, 301, 1180)
        break
      case 6:
        plate('chosen', 758, 0, 753)
        plate('preview-button', 1260, 0, 230)
        tap(t - 34.45, 452, 1260)
        break
      case 7:
        plate('preview', 921, 680, 1660)
        break
      case 8:
        plate('preview', 770, 680, 1660)
        plate('share', 1316)
        tap(t - 43.44, 845, 1300)
        break
      case 9:
        plate('reader', 923, 0, 1230)
        break
      case 10:
        plate('plan', 903, 0, 926)
        break
      case 11:
        plate('plan', 905, 0, 1395, 815)
        break
    }
    c.restore()
  }
  function draw(t) {
    sky(t)
    const index = story.findLastIndex(([start]) => start <= t)
    const [start, name, words] = story[index]
    const elapsed = t - start
    const enter = ease(elapsed / 0.53)
    if (t < 8) {
      const first = t < 4
      panorama(first ? 0.832 - elapsed * 0.004 : 0.582 + elapsed * 0.004, 2960 - 32 * elapsed, -38)
      group(0.25 + 0.75 * enter, 50 * (1 - enter), () => {
        voice(name, 1195)
        text(words, 1335, 128, ink, true, 76, 'left')
      })
      text('Оба молчат', 1645, 54, action, true)
      text('Вымышленная история', 1740, 40, muted)
    } else if (t < 58) {
      demo(t, index, elapsed, words)
    } else if (t < 72) {
      const later = t >= 66
      const now = later ? t - 66 : t - 58
      panorama(0.72, 1900 + now * 15, -87)
      text(later ? '19:05' : 'В следующий раз', 753, later ? 116 : 92, action, true)
      const base = later ? 14 : 12
      for (const i of [base, base + 1]) {
        const [when, who, phrase] = story[i]
        if (when > t) { continue }
        const y = i === base ? 928 : later ? 1324 : 1490
        const amount = ease((t - when) / 0.42)
        group(amount, 40 * (1 - amount), () => {
          voice(who, y)
          text(phrase, y + 118, later ? 122 : 100, ink, true, 78, 'left')
        })
      }
    } else {
      panorama(0.719, 1960 - (t - 72) * 15, 1136)
      c.drawImage(art.logo, 242, 196, 596, 596 * 44 / 180)
      const a = ease((t - 72) / 0.65)
      group(a, (1 - a) * 58, () => text(story[16][2], 573, 145, ink, true))
      const b = ease((t - 75) / 0.48)
      group(b, 42 * (1 - b), () => text(story[17][2], 981, 57, action))
    }
  }
  window.frame = (t) => {
    draw(t)
    return canvas.toDataURL('image/jpeg', 0.974).split(',')[1]
  }
}
