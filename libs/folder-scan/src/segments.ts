/** Границы в секундах. Конец интервала уже относится к следующей сцене. */
export interface Interval {
  start: number
  end: number
}
export interface Chapter {
  start: number
  end?: number
  title: string
}
export interface Segments {
  intro?: Interval
  outro?: Interval
}
export interface SkipAction {
  label: string
  target: number | 'next'
}

export function resolveSegments(chapters: Chapter[], duration: number, found: Segments = {}) {
  const valid = (s?: Interval) =>
    s && s.start >= 0 && s.start < duration && s.start < s.end && s.end <= duration + 0.25
      ? { start: s.start, end: Math.min(duration, s.end) }
      : undefined
  function marked(pattern: RegExp, last?: number) {
    for (const [index, chapter] of chapters.entries()) {
      if (!pattern.test(chapter.title.trim())) { continue }
      const end = chapter.end ?? chapters[index + 1]?.start ?? last
      if (end === undefined) { continue }
      const interval = valid({ start: chapter.start, end })
      if (interval && end - chapter.start <= 240) { return interval }
    }
    return undefined
  }
  const op = marked(/^(?:op|opening(?: credits)?|intro|опенинг|заставка)\s*\d*$/i)
  const ed = marked(/^(?:ed|ending|outro|(?:end |closing )?credits|эндинг|(?:финальные )?титры)\s*\d*$/i, duration)
  let intro = op ?? valid(found.intro)
  let outro = ed ?? valid(found.outro)
  if (intro && outro && intro.end > outro.start) {
    if (!op || ed) { intro = undefined }
    if (!ed || op) { outro = undefined }
  }
  // Встречаются пустые главы Post Credits на хвосте контейнера (66–152 мс).
  return { intro, outro, after: !!outro && duration - outro.end > 0.2 }
}

export function skipActions(
  { intro, outro, after }: ReturnType<typeof resolveSegments>,
  time: number,
  next: boolean,
): SkipAction[] {
  const active = (s: Interval) => time >= s.start && time + 0.002 < s.end
  if (intro && active(intro)) { return [{ label: 'Пропустить опенинг', target: intro.end }] }
  const actions: SkipAction[] = []
  if (outro && active(outro)) {
    if (after) { actions.push({ label: 'Пропустить эндинг', target: outro.end }) }
    if (next) { actions.push({ label: 'Следующая серия', target: 'next' }) }
  }
  return actions
}
