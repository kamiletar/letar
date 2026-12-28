/**
 * Индекс «Броня и Радар» (этап 5.5) — интерпретационный слой ПОВЕРХ normalized.
 *
 * Совместное чтение двух шкал повседневного опыта только в кабинете специалиста.
 * Пять ситуаций общие. Это темы разговора, у порога нет диагностического значения.
 */

/** Порог «высокого» по оси (середина шкалы 0–100) */
export const ARMOR_RADAR_THRESHOLD = 50

/** Квадрант индекса «Броня и Радар» */
export type ArmorRadarQuadrant = 'lightning-rod' | 'fortress' | 'bare-nerve' | 'even'

export interface ArmorRadarIndex {
  /** Балл брони (RES_PHYS), 0–100 */
  physical: number
  /** Балл радара (RES_AFF), 0–100 */
  affective: number
  quadrant: ArmorRadarQuadrant
  label: string
  labelEn: string
  /** Что означает сочетание — язык для психолога */
  description: string
  descriptionEn: string
  /** На что обратить внимание */
  attention: string
  attentionEn: string
}

const QUADRANTS: Record<ArmorRadarQuadrant, Omit<ArmorRadarIndex, 'physical' | 'affective' | 'quadrant'>> = {
  'lightning-rod': {
    label: 'Громоотвод',
    labelEn: 'Lightning Rod',
    description: 'В ответах сочетаются продолжение дел при дискомфорте и сильный отклик на чужие переживания.',
    descriptionEn: 'The answers combine carrying on through discomfort with a strong response to others’ distress.',
    attention: 'Вспомните один такой эпизод. Что вы заметили в себе и была ли возможность остановиться?',
    attentionEn: 'Can you recall a time like this? What did you notice in yourself and could you pause?',
  },
  fortress: {
    label: 'Крепость',
    labelEn: 'Fortress',
    description:
      'В ответах чаще встречается продолжение дел при дискомфорте. Спокойная реакция на эмоции другого совместима с заботой.',
    descriptionEn:
      'The answers often describe continuing despite discomfort. A calm response to someone’s feelings can still be caring.',
    attention: 'Когда вы решаете сделать перерыв? Как вы обычно показываете поддержку?',
    attentionEn: 'When do you decide to take a break? How do you usually show support?',
  },
  'bare-nerve': {
    label: 'Оголённый нерв',
    labelEn: 'Bare Nerve',
    description:
      'В ответах заметнее эмоциональный отклик. По этому сочетанию нельзя оценить точность восприятия чужих или телесных сигналов.',
    descriptionEn:
      'Emotional responses stand out in the answers. These scores cannot tell how accurately someone reads another person or their own body.',
    attention: 'В каких разговорах вам легко оставаться рядом и после каких хочется побыть в тишине?',
    attentionEn: 'Which conversations feel comfortable and when would you like quiet time afterwards?',
  },
  even: {
    label: 'Ровный фон',
    labelEn: 'Even Keel',
    description: 'Оба балла ниже условной границы. Возможны разные причины, в том числе мало знакомых ситуаций.',
    descriptionEn:
      'Both scores are below the descriptive cut-off. One possibility is that few situations felt familiar.',
    attention: 'Какая ситуация была вам знакома и как вы поступили в тот раз?',
    attentionEn: 'Which situation felt familiar and what did you do that time?',
  },
}

/**
 * Классифицировать сочетание брони (RES_PHYS) и радара (RES_AFF).
 * Оси делятся по середине шкалы; «Ровный фон» — когда ни одна ось не выражена.
 */
export function computeArmorRadar(
  physical: number,
  affective: number,
  threshold: number = ARMOR_RADAR_THRESHOLD,
): ArmorRadarIndex {
  const armorHigh = physical >= threshold
  const radarHigh = affective >= threshold

  let quadrant: ArmorRadarQuadrant
  if (armorHigh && radarHigh) {
    quadrant = 'lightning-rod'
  } else if (armorHigh && !radarHigh) {
    quadrant = 'fortress'
  } else if (!armorHigh && radarHigh) {
    quadrant = 'bare-nerve'
  } else {
    quadrant = 'even'
  }

  return { physical, affective, quadrant, ...QUADRANTS[quadrant] }
}
