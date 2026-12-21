// Демо работает с диска. Сверка осей, геометрии и покрытия с приложением — parity.mjs.
globalThis.teamBrief = (() => {
  const axes = {
    all: 'PAR SZD SZT ANT BOR HIS NAR AVD DEP OBC INA HYI ASD HUM KAN FAI MAC SAD MAS BAR DPR PAG DIR ALX AAX AAV HON'
      .split(' '),
    both: ['HUM', 'MAC', 'FAI', 'ANT', 'KAN', 'NAR'],
    light: ['HUM', 'KAN', 'FAI'],
    dark: ['ANT', 'NAR', 'MAC'],
  }

  // Вымышленные результаты. Каждая строка — баллы Иры, Мии и Льва в процентах.
  const scores = {
    PAR: [46, 25, 34],
    SZD: [63, 26, 45],
    SZT: [58, 34, 24],
    ANT: [18, 32, 78],
    BOR: [33, 44, 22],
    HIS: [22, 62, 46],
    NAR: [35, 47, 36],
    AVD: [77, 24, 16],
    DEP: [30, 21, 17],
    OBC: [88, 45, 28],
    INA: [29, 38, 21],
    HYI: [21, 46, 37],
    ASD: [48, 33, 19],
    HUM: [58, 91, 38],
    KAN: [66, 82, 54],
    FAI: [82, 44, 28],
    MAC: [23, 37, 86],
    SAD: [0, 18, 12],
    MAS: [45, 34, 16],
    BAR: [21, 28, 11],
    DPR: [32, 19, 22],
    PAG: [24, 15, 27],
    DIR: [32, 84, 37],
    ALX: [28, 10, 43],
    AAX: [38, 29, 22],
    AAV: [26, 19, 37],
    HON: [60, 52, 29],
  }
  const people = ['ira', 'mia', 'lev']
  function example() {
    return Object.fromEntries(people.map((id, i) => {
      const normalized = {}, relevantCounts = {}
      for (const [j, code] of axes.all.entries()) {
        normalized[code] = scores[code][i]
        relevantCounts[code] = 8 + (j + i * 3) % 12
      }
      return [id, { id, normalized, relevantCounts }]
    }))
  }
  function point(profile, code) {
    const score = profile.normalized?.[code]
    const count = profile.relevantCounts?.[code]
    if (
      !Number.isFinite(score) || score < 0 || score > 100 || !Number.isInteger(count) || count < 5
      || profile.confidence?.[code] === 'insufficient'
    ) { return null }
    return { id: profile.id, code, score, count }
  }
  function coordinates(code, triads, score) {
    const codes = triads ? axes.both : axes.all
    const angle = codes.indexOf(code) * 2 * Math.PI / codes.length
    const radius = score * (triads ? 1.368 : 1.35)
    return { x: 180 + radius * Math.sin(angle), y: 180 - radius * Math.cos(angle) }
  }
  function segments(codes, profile) {
    return codes.flatMap((c, i) => {
      const next = codes[(i + 1) % codes.length]
      return point(profile, c) && point(profile, next) ? [[c, next]] : []
    })
  }

  // Редакционный порог взят из together/interactions. Это отбор сюжетов, не тест пригодности.
  const salient = 40
  const rules = [
    ['critique', 'AVD', 'DIR'],
    ['plan', 'FAI', 'MAC'],
    ['choice', 'KAN', 'ANT'],
    ['pace', 'OBC', 'HYI'],
    ['support', 'HUM', 'NAR'],
    ['space', 'SZD', 'HIS'],
  ]
  function pair(a, b) {
    const candidates = []
    for (const [rule, left, right] of rules) {
      const options = [[a, b], [b, a]].map(([one, two]) => {
        const first = point(one, left), second = point(two, right)
        if (!first || !second) { return null }
        return { rule, first, second, weight: Math.min(first.score, second.score) }
      }).filter((x) => x && x.weight >= salient).sort((x, y) => y.weight - x.weight)
      // При равных встречных сочетаниях нельзя назначить роли по порядку имён.
      if (options.length && options[0].weight !== options[1]?.weight) { candidates.push(options[0]) }
    }
    return candidates.sort((x, y) => y.weight - x.weight)[0] ?? null
  }
  function buildBrief(profiles) {
    const active = people.map((id) => profiles.find((p) => p.id === id)).filter(Boolean)
    const pairs = active.flatMap((p, i) => active.slice(i + 1).map((other) => pair(p, other))).filter(Boolean)
    // Один сильный сигнал у каждого из трёх разных людей. Сравниваем одну шкалу за раз.
    const leads = ['OBC', 'HUM', 'ANT'].map((code) => {
      const rows = active.map((p) => point(p, code))
      if (rows.length !== 3 || rows.includes(null)) { return null }
      rows.sort((a, b) => b.score - a.score)
      return rows[0].score >= salient && rows[0].score - rows[1].score >= 20 ? rows[0] : null
    })
    const team = leads.every(Boolean) && new Set(leads.map((p) => p.id)).size === 3 ? leads : null
    let blindSpot = null
    if (active.length >= 2) {
      for (const code of ['KAN', 'OBC', 'FAI']) {
        const evidence = active.map((p) => point(p, code))
        if (evidence.every((p) => p && p.score >= salient)) {
          blindSpot = { code, evidence }
          break
        }
      }
    }
    return { team, pairs, blindSpot }
  }

  return { example, buildBrief, people, axes, point, coordinates, segments, rules }
})()
