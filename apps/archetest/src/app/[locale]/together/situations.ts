import type { Kind, Sheet } from './model'
import { topic } from './topics'

// Варианты соответствуют ответу получателя на вопрос «Когда работа встала».
const workHelp = [
  [
    '«На каком шаге застопорилось? Хочешь, я задам пару вопросов, чтобы найти причину?»',
    '“Where did you get stuck? Want me to ask a couple of questions so we can figure out why?”',
  ],
  [
    '«Могу показать, как мы решили похожую задачу. Какую часть примера тебе полезнее увидеть?»',
    '“I can show you how we solved a similar task. Which part of the example would help most?”',
  ],
  [
    '«Давай десять минут разберём один трудный шаг. С какого начнём?»',
    '“Shall we spend ten minutes on one tricky step? Which one should we start with?”',
  ],
]

export function offerWorkHelp(receiver: Sheet, lang: string) {
  const wanted = receiver.answers[4]
  return wanted === null ? topic(4, lang, 'work').ask : workHelp[wanted][lang === 'ru' ? 0 : 1]
}

// Фразы привязаны к вариантам ответа домашнего банка.
const responses: [string, string][][] = [
  [['Укажем, кто отвечает за ужин от покупки до уборки?', 'Who owns dinner from shopping to clearing up?'], [
    'Я возьму ужин на этой неделе. Поменяемся в понедельник?',
    'I can cover dinner this week. Swap on Monday?',
  ], [
    'Вечером сверим силы и оставим одно обязательное дело?',
    'Could we check our energy tonight and keep one essential task?',
  ]],
  [['В воскресенье прикинем обязательные траты на неделю?', 'Can we list the week’s essentials on Sunday?'], [
    'Выберем сумму, выше которой сначала спрашиваем друг друга?',
    'What amount should trigger a check-in first?',
  ], ['Сколько каждый может потратить по своему выбору?', 'How much can each of us spend independently?']],
  [['В четверг вечером предложу два варианта. Выберем один?', 'I’ll offer two ideas on Thursday. Shall we pick one?'], [
    'Оставим выбор до завтрака? Утром предложу одну идею.',
    'Can we decide over breakfast? I’ll bring an idea.',
  ], [
    'Выделим субботу с двух до пяти, а место уточним утром?',
    'Can we save two to five on Saturday and pick the place that morning?',
  ]],
  [[
    'Мне нужно полчаса тишины. Поставлю таймер и потом дам знак.',
    'I need half an hour of quiet. I’ll set a timer and check back.',
  ], [
    'Хочу рассказать одну вещь про день. У тебя есть пять минут?',
    'I have one story about today. Do you have five minutes?',
  ], ['Хочешь вместе приготовить чай или пройтись?', 'Would you like to make tea or walk together?']],
  [['Послушай меня пять минут без советов, пожалуйста.', 'Could you listen for five minutes without advice?'], [
    'Можешь сегодня взять на себя ужин? Можно отказаться.',
    'Could you take dinner tonight? It’s okay to say no.',
  ], [
    'Мне нужно побыть в одиночестве до восьми. Потом напишу.',
    'I need time alone until eight. I’ll text afterwards.',
  ]],
  [['Мне нужна пауза. Давай в семь обменяемся хотя бы знаком?', 'I need a break. Can we exchange a signal at seven?'], [
    'Мне важно знать, вернёмся ли мы к теме. Назначим время?',
    'I need to know if we’ll come back to this. Can we pick a time?',
  ], [
    'Есть силы обсудить один вопрос сейчас? Если нет, давай прервёмся.',
    'Do you have energy for one issue now? We can pause.',
  ]],
  [['Тебе сейчас удобно? Можно сказать нет.', 'Does now work? No is fine.'], [
    'Как насчёт пятницы? Скажи завтра, если захочешь.',
    'How about Friday? Let me know tomorrow if you like.',
  ], [
    'Оставлю приглашение здесь. Если ответа нет, планов не строю.',
    'Here’s an invitation. Without a reply I won’t make plans.',
  ]],
  [['Могу принять гостей и убрать после. Ты за?', 'I can host and clean up. Would that suit you?'], [
    'Можем встретиться в кафе? Я найду место.',
    'Could we meet at a café? I’ll find one.',
  ], ['Сегодня мне нужен тихий вечер. Предложу другую дату.', 'I need a quiet night. I’ll offer another date.']],
  [['Дай мне пять минут помечтать, пока без решения.', 'Can we dream for five minutes before deciding?'], [
    'Сколько времени у нас есть на эту идею?',
    'How much time do we have for this idea?',
  ], ['Какой один шаг попробуем до пятницы?', 'What single step could we try by Friday?']],
  [['Спроси вечером, что у меня получилось. Я покажу.', 'Ask me what I made tonight. I’ll show you.'], [
    'Можешь освободить мне час в субботу?',
    'Could you free up an hour for me on Saturday?',
  ], [
    'Попробуем вместе десять минут, без обязательств?',
    'Could we try it together for ten minutes with no commitment?',
  ]],
  [['Хочешь, я просто послушаю?', 'Want me to just listen?'], [
    'Могу взять одно дело. Какое тебе сейчас мешает?',
    'I can take one task. Which would help most?',
  ], ['Оставить тебе время в тишине?', 'Would you like some quiet time?']],
]
export function phrase(me: Sheet, other: Sheet, id: number, kind: Kind, lang: string) {
  const own = me.answers[id]
  if (own === null) { return '' }
  const ru = lang === 'ru'
  if (kind === 'couple' || kind === 'home') {
    // При помощи важнее прямая просьба получателя.
    const pick = id === 10 ? other.answers[4] ?? own : own
    return responses[id][pick][ru ? 0 : 1]
  }
  const item = topic(id, lang, kind)
  return ru
    ? 'Мне ближе вариант «' + item.answers[own] + '». ' + item.ask
    : 'I prefer “' + item.answers[own] + '”. ' + item.ask
}
