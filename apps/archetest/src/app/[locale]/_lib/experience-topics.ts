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
  {
    id: 'feelings',
    codes: ['ALX'],
    ru: ['Алекситимия', 'Как найти слова для того, что я чувствую?'],
    en: ['Alexithymia', 'How can I find words for what I feel?'],
  },
  {
    id: 'closeness',
    codes: ['AAX', 'AAV'],
    ru: ['Привязанность', 'Почему я жду ответа, а потом хочу побыть один?'],
    en: ['Attachment', 'Why do I wait for a reply and then want some space?'],
  },
  {
    id: 'protest',
    codes: ['PAG'],
    ru: ['Пассивная агрессия', 'Как сказать «нет» до того, как накопится обида?'],
    en: ['Passive aggression', 'How can I say no before resentment builds?'],
  },
  {
    id: 'candour',
    codes: ['DIR'],
    ru: ['Радикальная честность', 'Как сказать правду и сохранить контакт?'],
    en: ['Radical honesty', 'How can I be candid and stay connected?'],
  },
  {
    id: 'resonance',
    codes: ['RES_AFF'],
    ru: ['Аффективный резонанс', 'Как помочь, когда меня тоже захлестнули чувства?'],
    en: ['Affective resonance', 'How can I help when I feel overwhelmed too?'],
  },
  {
    id: 'interests',
    codes: ['SPEC_INT'],
    ru: ['Специальные интересы', 'Что даёт мне погружение в любимую тему?'],
    en: ['Special interests', 'What do I get from going deep into a favourite subject?'],
  },
  {
    id: 'fairness',
    codes: ['HON'],
    ru: ['Честность и скромность', 'Как разделить признание за общую работу?'],
    en: ['Honesty and humility', 'How do we share credit for work we did together?'],
  },
  {
    id: 'limits',
    codes: ['SAD', 'MAS'],
    ru: ['Садизм и мазохизм · границы понятий', 'Чья это шутка и кто может её остановить?'],
    en: ['Sadism and masochism · limits of the terms', 'Whose joke is it and who can stop it?'],
  },
  {
    id: 'body',
    codes: ['RES_PHYS'],
    ru: ['Физическая броня', 'Когда пора прерваться, даже если я ещё справляюсь?'],
    en: ['Physical armour', 'When do I need a break even if I can keep going?'],
  },
] as const
type Topic = typeof topics[number]
export type Theme = Topic['id']
