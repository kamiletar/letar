import { DARK_TRIAD_CODES, LIGHT_TRIAD_CODES } from '../_data/personality-types'
import { ATTENTION_CODES } from './profile-sections'

// Нейтральные якоря ведут к чтению. Они не кодируют вывод о человеке.
export const topics = [
  {
    id: 'focus',
    codes: ATTENTION_CODES,
    ru: ['СДВГ', 'Как вернуться к делу после отвлечения?'],
    en: ['ADHD', 'How do I pick up where I left off?'],
  },
  {
    id: 'senses',
    codes: ['ASD'],
    ru: ['РАС', 'Что поможет мне слышать человека в шумном месте?'],
    en: ['Autism', 'How can I follow a conversation in a noisy place?'],
  },
  {
    id: 'rhythm',
    codes: [...ATTENTION_CODES, 'ASD'],
    ru: ['РАССДВГ · AuDHD', 'Как сохранить привычный порядок и место для нового?'],
    en: ['AuDHD', 'How can I have a routine with room for novelty?'],
  },
  {
    id: 'energy',
    codes: ['BAR'],
    ru: ['БАР', 'Как заметить, что сон и запас сил изменились?'],
    en: ['Bipolar disorder', 'Which changes in sleep and energy deserve attention?'],
  },
  {
    id: 'interest',
    codes: ['DPR'],
    ru: ['ДПР · Снижение настроения', 'Что делать, если любимое занятие перестало радовать?'],
    en: ['DPR · Low mood', 'What if something I love stops bringing me joy?'],
  },
  {
    id: 'light',
    codes: LIGHT_TRIAD_CODES,
    ru: ['Светлая триада', 'Как помочь и оставить другому право выбора?'],
    en: ['Light triad', 'How can I help and leave the choice to someone else?'],
  },
  {
    id: 'dark',
    codes: DARK_TRIAD_CODES,
    ru: ['Тёмная триада', 'Где заканчивается настойчивость и начинается давление?'],
    en: ['Dark triad', 'When does persistence become pressure?'],
  },
] as const
type Topic = typeof topics[number]
export type Theme = Topic['id']
