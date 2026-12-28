import type { PersonalityTypeCode, ScaleCode } from '../_data/personality-types'
import { ALL_SCALE_CODES, SCORED_SCALE_CODES } from '../_data/personality-types'
import { BANK_SCORING_DATA, type ScoringData } from './scoring-core'

interface QuestionScales {
  dominant: ScaleCode | null
  axes: readonly PersonalityTypeCode[]
}

/** Кеш принадлежит одной редакции. Одинаковая позиция в пробной выдаче не меняет рабочую. */
export function createSelectionIndex(data: ScoringData) {
  const cache = new Map<number, QuestionScales>()
  return (sortOrder: number): QuestionScales => {
    const cached = cache.get(sortOrder)
    if (cached) { return cached }
    const weights = data.perQuestionMax[sortOrder + 1]
    let dominant: ScaleCode | null = null
    let bestScore = 0
    // При равенстве остаётся первая шкала в порядке SCORED_SCALE_CODES.
    for (const code of SCORED_SCALE_CODES) {
      const score = weights?.[code] ?? 0
      if (score > bestScore) {
        dominant = code
        bestScore = score
      }
    }
    const scales = { dominant, axes: ALL_SCALE_CODES.filter((code) => weights?.[code] > 0) }
    if (weights) { cache.set(sortOrder, scales) }
    return scales
  }
}

export const activeSelectionIndex = createSelectionIndex(BANK_SCORING_DATA)

export function getDominantScale(sortOrder: number): ScaleCode | null {
  return activeSelectionIndex(sortOrder).dominant
}

/** Вопрос с минимальными данными для стратификации */
export interface StratifiableQuestion {
  id: string
  sortOrder: number
}

/**
 * Стратифицированная выборка вопросов.
 *
 * Алгоритм:
 * 1. Группируем доступные вопросы по доминантной шкале
 * 2. Распределяем слоты пропорционально размеру каждой группы
 * 3. Гарантируем минимум 1 слот для каждой шкалы (если есть вопросы)
 * 4. Случайно выбираем вопросы из каждой группы
 * 5. Финальное перемешивание всей порции
 */
export function stratifiedSelect<T extends StratifiableQuestion>(
  questions: T[],
  count: number,
  random: () => number = Math.random,
  index = activeSelectionIndex,
): T[] {
  if (questions.length <= count) {
    // Все вопросы влезают — просто перемешиваем
    return fisherYatesShuffle([...questions], random)
  }

  // Группируем по доминантной шкале
  const buckets = new Map<ScaleCode, T[]>()
  const uncategorized: T[] = []

  for (const code of SCORED_SCALE_CODES) {
    buckets.set(code, [])
  }

  for (const q of questions) {
    const { dominant } = index(q.sortOrder)
    if (dominant) {
      buckets.get(dominant)!.push(q)
    } else {
      uncategorized.push(q)
    }
  }

  // Распределяем слоты пропорционально
  const totalCategorized = questions.length - uncategorized.length
  const slots = new Map<ScaleCode, number>()
  let allocated = 0

  // Первый проход: гарантируем минимум 1 слот для непустых групп
  for (const code of SCORED_SCALE_CODES) {
    const bucket = buckets.get(code)!
    if (bucket.length > 0) {
      slots.set(code, 1)
      allocated++
    } else {
      slots.set(code, 0)
    }
  }

  // Второй проход: распределяем оставшиеся слоты пропорционально
  const remaining = count - allocated
  if (remaining > 0 && totalCategorized > 0) {
    // Считаем пропорциональные доли для шкал с вопросами
    const nonEmptyScales = SCORED_SCALE_CODES.filter((code) => buckets.get(code)!.length > 0)
    const fractionalSlots: { code: ScaleCode; fraction: number }[] = []

    for (const code of nonEmptyScales) {
      const bucketSize = buckets.get(code)!.length
      const fraction = (bucketSize / totalCategorized) * remaining
      const wholeExtra = Math.floor(fraction)
      slots.set(code, slots.get(code)! + wholeExtra)
      allocated += wholeExtra
      fractionalSlots.push({ code, fraction: fraction - wholeExtra })
    }

    // Дробные остатки — добавляем по одному, начиная с наибольшего остатка
    fractionalSlots.sort((a, b) => b.fraction - a.fraction)
    let leftover = count - allocated
    for (const { code } of fractionalSlots) {
      if (leftover <= 0) {
        break
      }
      slots.set(code, slots.get(code)! + 1)
      leftover--
    }
  }

  // Не превышаем размер корзины
  let cut = 0
  for (const code of SCORED_SCALE_CODES) {
    const bucket = buckets.get(code)!
    const slotCount = slots.get(code)!
    if (slotCount > bucket.length) {
      cut += slotCount - bucket.length
      slots.set(code, bucket.length)
    }
  }

  // Срезанные слоты отдаём шкалам с запасом вопросов — по одному, начиная с самой большой
  // свободной корзины. Без этого порция на поздней стадии прохождения (редкие шкалы почти
  // исчерпаны) выходила короче заявленной: 46 вопросов вместо 50
  while (cut > 0) {
    const spare = SCORED_SCALE_CODES.filter((code) => buckets.get(code)!.length > slots.get(code)!)
    if (spare.length === 0) {
      break
    }
    spare.sort((a, b) => buckets.get(b)!.length - slots.get(b)! - (buckets.get(a)!.length - slots.get(a)!))
    for (const code of spare) {
      if (cut === 0) {
        break
      }
      slots.set(code, slots.get(code)! + 1)
      cut--
    }
  }

  // Выбираем случайные вопросы из каждой корзины
  const selected: T[] = []

  for (const code of SCORED_SCALE_CODES) {
    const bucket = buckets.get(code)!
    const slotCount = slots.get(code)!
    if (slotCount === 0) {
      continue
    }

    const shuffled = fisherYatesShuffle([...bucket], random)
    selected.push(...shuffled.slice(0, slotCount))
  }

  // Добавляем некатегоризированные если есть свободные слоты
  if (selected.length < count && uncategorized.length > 0) {
    const extra = fisherYatesShuffle([...uncategorized], random)
    selected.push(...extra.slice(0, count - selected.length))
  }

  // Финальное перемешивание (чтобы вопросы одной шкалы не шли подряд)
  return fisherYatesShuffle(selected, random)
}

/** Fisher-Yates shuffle (для прогноза передаём отдельный генератор) */
export function fisherYatesShuffle<T>(arr: T[], random: () => number = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
