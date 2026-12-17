import { agreement } from './agreements'
import { familyTopics } from './family-topics'
import { friendsTopics } from './friends-topics'
import type { Kind, Sheet, Trait } from './model'
import { workTopics } from './work-topics'
export interface Topic {
  title: string
  question: string
  answers: [string, string, string]
  thanks: [string, string, string]
  insight: string
  ask: string
  plan: string
}
// Позиции закреплены в сохранённых листах. При смене смысла нужна новая версия.
export interface Scenario {
  traits: Trait[]
  discuss: boolean
  // Если вопрос о желаемой реакции, благодарность произносит выбравший её человек.
  thanksForResponse?: boolean
  ru: Topic
  en: Topic
}
const topics: Scenario[] = [
  {
    traits: [
      'OBC',
      'DEP',
    ],
    discuss: false,
    ru: {
      title: 'Домашние дела',
      question: 'Как вам удобнее делить домашние дела?',
      answers: [
        'Закрепить за каждым свои дела',
        'Меняться каждую неделю',
        'Смотреть, у кого сегодня больше сил',
      ],
      thanks: [
        'что берёшь на себя дело от начала до конца',
        'что меняешься со мной делами, когда мне нужна передышка',
        'что замечаешь, когда у меня мало сил',
      ],
      insight: 'Кто замечает, что кончаются продукты, и составляет список? Эту часть работы легко упустить.',
      ask: 'Какое дело ты хочешь на неделю целиком передать мне?',
      plan: 'Выберем два дела. Каждый возьмёт одно целиком, от планирования до уборки, и сможет попросить о подмене.',
    },
    en: {
      title: 'Chores',
      question: 'How would you like to split chores?',
      answers: [
        'Keep regular responsibilities',
        'Rotate every week',
        'See who has energy today',
      ],
      thanks: [
        'taking on a task from start to finish',
        'being willing to switch things up',
        'noticing when I’m low on energy',
      ],
      insight: 'Who notices when groceries run low and makes the list? This part of the work can be easy to miss.',
      ask: 'Which task would you like me to take off your plate for a week?',
      plan: 'Pick two tasks. Each of us will own one from planning to cleanup, with the option of asking to swap.',
    },
  },
  {
    traits: [
      'PAR',
      'ANT',
    ],
    discuss: true,
    ru: {
      title: 'Деньги',
      question: 'Как вам спокойнее решать, на что потратить общие деньги?',
      answers: [
        'Составить бюджет заранее',
        'Обсуждать крупные покупки',
        'Оставить каждому свободную сумму',
      ],
      thanks: [
        'что помогаешь нам планировать расходы',
        'что обсуждаешь со мной важные покупки',
        'что оставляешь мне свободу выбора',
      ],
      insight:
        'Спонтанная покупка может порадовать одного и застать другого врасплох. Полезно заранее определить границу общей ответственности.',
      ask: 'О какой покупке тебе важно знать заранее?',
      plan: 'Назовём сумму, выше которой сначала спрашиваем друг друга. Решим, какую часть денег каждый тратит сам.',
    },
    en: {
      title: 'Money',
      question: 'How would you like to handle shared spending?',
      answers: [
        'Make a budget in advance',
        'Check in about big purchases',
        'Keep an amount each can spend freely',
      ],
      thanks: [
        'helping us plan ahead',
        'checking in about important purchases',
        'leaving room for personal choices',
      ],
      insight:
        'A spontaneous purchase can delight one of you and catch the other off guard. It helps to decide where joint responsibility begins.',
      ask: 'Which purchases would you like to hear about first?',
      plan:
        'Agree on an amount above which we check with each other. Decide how much each of us can spend independently.',
    },
  },
  {
    traits: [
      'OBC',
      'SZT',
    ],
    discuss: false,
    ru: {
      title: 'Выходной',
      question: 'Когда хочется решить, как провести свободную субботу?',
      answers: [
        'Уже в четверг',
        'Утром по настроению',
        'Заранее выбрать время, а место потом',
      ],
      thanks: [
        'что планируешь наш отдых. Мне приятно ждать поездки вместе с тобой',
        'что спрашиваешь, на что у меня сегодня есть силы',
        'что оставляешь место сюрпризам',
      ],
      insight:
        '«Решим утром» для одного может означать свободу, а для другого — ещё один открытый вопрос. Даже если вы оба любите планировать, оставьте возможность передумать.',
      ask: 'Что тебе нужно знать уже в пятницу, чтобы спокойно ждать субботы?',
      plan:
        'В пятницу договоримся позавтракать вместе в 11. За завтраком выберем, едем за город или гуляем рядом с домом.',
    },
    en: {
      title: 'A day off',
      question: 'When would you like to decide how to spend a free Saturday?',
      answers: [
        'By Thursday',
        'On the morning, depending on my mood',
        'Pick a time first and a place later',
      ],
      thanks: [
        'giving me a trip to look forward to',
        'reminding me to check how we feel',
        'leaving space for surprises',
      ],
      insight:
        '“Let’s decide in the morning” can feel like freedom or like an open question. Even if you both like plans, leave room for a change of heart.',
      ask: 'What would you like to know by Friday to look forward to Saturday?',
      plan:
        'On Friday we’ll agree to have breakfast together at 11. Over breakfast we’ll pick a day trip or a walk nearby.',
    },
  },
  {
    traits: [
      'SZD',
      'HIS',
    ],
    discuss: false,
    ru: {
      title: 'После работы',
      question: 'Что хочется сделать в первые полчаса дома?',
      answers: [
        'Побыть в тишине',
        'Рассказать, как прошёл день',
        'Заняться чем-то вместе',
      ],
      thanks: [
        'что показываешь, когда нужно выдохнуть',
        'что делишься со мной своим днём',
        'что находишь для нас общее занятие',
      ],
      insight:
        'Молчание после насыщенного дня легко принять на свой счёт. Короткое приветствие может дать и ощущение близости, и время выдохнуть.',
      ask: 'Как дать тебе понять, что я радуюсь встрече, даже если мне нужен отдых?',
      plan: 'При встрече поздороваемся и спросим, хочется ли поговорить сейчас или после ужина.',
    },
    en: {
      title: 'After work',
      question: 'What would you like to do in your first half hour at home?',
      answers: [
        'Have some quiet time',
        'Talk about my day',
        'Do something together',
      ],
      thanks: [
        'letting me know when you need a breather',
        'sharing your day with me',
        'finding something for us to do together',
      ],
      insight:
        'It is easy to take silence after a long day personally. A brief greeting can leave room for both connection and rest.',
      ask: 'How can I show I’m happy to see you even if I need a break?',
      plan: 'When we meet, we’ll say hello and ask whether to catch up now or after dinner.',
    },
  },
  {
    traits: [
      'DEP',
      'BOR',
    ],
    discuss: true,
    ru: {
      title: 'Принять заботу',
      question: 'Что вам особенно нужно после тяжёлого дня?',
      answers: [
        'Чтобы меня выслушали',
        'Чтобы помогли с делами',
        'Чтобы дали мне отдохнуть в одиночестве',
      ],
      thanks: [
        'что доверяешь мне свои переживания',
        'что говоришь, где нужна помощь',
        'что подсказываешь, когда лучше дать тебе отдохнуть',
      ],
      insight:
        'Иногда советов и решений уже достаточно, а хочется просто рассказать, что случилось. Проверяйте, какая помощь нужна именно сегодня.',
      ask: 'По чему ты поймёшь, что я рядом?',
      plan: 'В тяжёлый день спросим «Послушать тебя, помочь с чем-то или дать тебе время?» и примем ответ.',
    },
    en: {
      title: 'Receiving care',
      question: 'What helps you most after a difficult day?',
      answers: [
        'Being heard',
        'Getting help with chores',
        'Having time to rest alone',
      ],
      thanks: [
        'trusting me with your feelings',
        'telling me where I can help',
        'letting me know when you need rest',
      ],
      insight:
        'Sometimes there are plenty of solutions and you just want to tell someone what happened. Check what would help today.',
      ask: 'What helps you feel that I’m here for you?',
      plan:
        'On a hard day we’ll ask “Would you like me to listen, help out or give you space?” and respect the answer.',
    },
  },
  {
    traits: [
      'SZD',
      'BOR',
      'AVD',
    ],
    discuss: true,
    ru: {
      title: 'После ссоры',
      question: 'Разговор зашёл по кругу. Что вам поможет?',
      answers: [
        'Взять паузу в тишине',
        'Услышать, что мы ещё поговорим',
        'Спокойно договорить сейчас',
      ],
      thanks: [
        'что замечаешь, когда пора перевести дух',
        'что напоминаешь, как важно вернуться к разговору',
        'что хочешь разобраться вместе',
      ],
      insight:
        'За просьбой «побудь со мной» иногда стоит короткий вопрос «мы ещё поговорим?». На него можно ответить до перерыва. Если тишина нужна обоим, решите, кто первым вернётся к теме.',
      ask: 'Какие слова помогут тебе спокойно взять паузу?',
      plan:
        'Любой из нас может предложить паузу. Тот, кто её предложил, через полчаса спросит, готовы ли мы продолжить. Если рано, выберем другое время.',
    },
    en: {
      title: 'After a disagreement',
      question: 'You’re going in circles. What would help?',
      answers: [
        'Take a quiet break',
        'Know we will talk again',
        'Finish talking calmly now',
      ],
      thanks: [
        'noticing when it’s time to pause',
        'reminding me to come back to the conversation',
        'wanting to work things out together',
      ],
      insight:
        '“Stay with me” can mean “Will we talk again?” You can answer that before a break. If you both prefer silence, decide who will restart the conversation.',
      ask: 'What words would help you feel comfortable taking a break?',
      plan:
        'Either of us can call a pause. Whoever asks will check in after half an hour. If either needs more time, we’ll pick another time.',
    },
  },
  {
    traits: [
      'AVD',
      'PAR',
    ],
    discuss: true,
    ru: {
      title: 'Личные границы',
      question: 'Как лучше попросить о времени вдвоём?',
      answers: [
        'Спросить прямо сейчас',
        'Предложить заранее',
        'Оставить приглашение без ожидания ответа',
      ],
      thanks: [
        'что говоришь прямо о своих желаниях',
        'что оставляешь мне время подготовиться',
        'что даёшь время решить',
      ],
      insight:
        'Приятное приглашение оставляет возможность сказать «сегодня нет». Даже знакомые жесты могут ощущаться по-разному в разные дни.',
      ask: 'Как мне показать, что ты можешь свободно отказаться?',
      plan: 'Перед совместным вечером уточним, есть ли у обоих желание и силы. Любой может отказаться без объяснений.',
    },
    en: {
      title: 'Boundaries',
      question: 'How would you like to be asked to spend time together?',
      answers: [
        'Ask me in the moment',
        'Suggest it in advance',
        'Leave an open invitation',
      ],
      thanks: [
        'being direct about what you want',
        'giving me time to get ready',
        'giving me time to decide',
      ],
      insight:
        'A welcome invitation leaves room for “not today”. Even familiar gestures can feel different on different days.',
      ask: 'How can I make it easy for you to say no?',
      plan:
        'Before an evening together we’ll check that we both want it and have the energy. Either can decline without explaining.',
    },
  },
  {
    traits: [
      'HIS',
      'SZD',
    ],
    discuss: true,
    ru: {
      title: 'Гости',
      question: 'Друзья хотят заглянуть вечером. Какой вариант вам ближе?',
      answers: [
        'С радостью принять дома',
        'Встретиться вне дома',
        'Перенести на другой день',
      ],
      thanks: [
        'что помогаешь собирать друзей вместе',
        'что бережёшь тишину дома',
        'что напоминаешь о праве на отдых',
      ],
      insight:
        'Для одного гости могут быть способом восстановить силы, для другого — поводом искать тихое место. Участие в гостеприимстве тоже требует сил.',
      ask: 'Как мы поймём, что сегодня лучше встретиться вне дома?',
      plan:
        'До приглашения гостей спросим друг друга. Если кому-то нужен тихий вечер, встретимся с друзьями в другом месте.',
    },
    en: {
      title: 'Guests',
      question: 'Friends want to drop by tonight. What would you prefer?',
      answers: [
        'Welcome them at home',
        'Meet somewhere else',
        'Pick another day',
      ],
      thanks: [
        'bringing people together',
        'keeping home peaceful',
        'reminding me it’s okay to rest',
      ],
      insight: 'Company can recharge one person while another needs a quiet corner. Hosting also takes energy.',
      ask: 'How will we know when it’s better to meet outside our home?',
      plan:
        'We’ll check with each other before inviting guests. If either needs a quiet evening, we’ll meet friends elsewhere.',
    },
  },
  {
    traits: [
      'NAR',
      'OBC',
    ],
    discuss: false,
    ru: {
      title: 'Будущее',
      question: 'С чего хочется начать разговор об общем будущем?',
      answers: [
        'Помечтать без ограничений',
        'Сверить возможности',
        'Наметить ближайший шаг',
      ],
      thanks: [
        'что делишься со мной мечтами',
        'что помогаешь понять, на что мы можем рассчитывать',
        'что помогаешь перейти от идеи к делу',
      ],
      insight:
        'Один может обсуждать мечту вслух, пока другой уже считает расходы. Уточните, на каком этапе разговора вы сейчас.',
      ask: 'Какую мечту тебе хочется пока просто рассказать?',
      plan: 'Выделим 15 минут на идеи без оценки. В конце спросим, хотим ли мы выбрать один маленький шаг.',
    },
    en: {
      title: 'Future',
      question: 'Where would you start a conversation about your shared future?',
      answers: [
        'Dream without limits',
        'Look at what’s feasible',
        'Pick the next step',
      ],
      thanks: [
        'sharing your dreams with me',
        'helping us see what’s possible',
        'turning an idea into a first step',
      ],
      insight:
        'One of you might be thinking aloud while the other is already estimating costs. Check which part of the conversation you’re in.',
      ask: 'Which dream would you like to share without deciding anything yet?',
      plan: 'Take 15 minutes to share ideas freely. At the end, ask if we want to pick a small step.',
    },
  },
  {
    traits: [
      'SZT',
      'NAR',
      'ANT',
    ],
    discuss: false,
    ru: {
      title: 'Увлечения',
      question: 'Как лучше поддержать ваше новое увлечение?',
      answers: [
        'Попросить показать, что получается',
        'Освободить мне время',
        'Попробовать вместе со мной',
      ],
      thanks: [
        'что показываешь мне свои находки',
        'что даёшь мне возможность поддержать твоё увлечение',
        'что зовёшь меня попробовать вместе',
      ],
      insight:
        'Интерес можно проявить и вопросом о занятии, и свободным вечером. Уточните, хочется ли человеку сейчас показывать первые попытки.',
      ask: 'Какую часть этого занятия тебе хочется оставить только для себя?',
      plan: 'Каждый назовёт одно занятие и конкретную помощь, которая пригодилась бы на этой неделе.',
    },
    en: {
      title: 'Interests',
      question: 'How can someone support your new interest?',
      answers: [
        'Ask to see what I’m doing',
        'Free up time for me',
        'Try it with me',
      ],
      thanks: [
        'showing me what you’ve discovered',
        'letting me support your interests',
        'inviting me to try it with you',
      ],
      insight:
        'A curious question and a free evening can both show interest. Check before asking to see early attempts.',
      ask: 'What part of this activity would you like to keep for yourself?',
      plan: 'Each of us will name an interest and one way the other could help this week.',
    },
  },
  {
    traits: [
      'DEP',
      'HIS',
    ],
    discuss: false,
    ru: {
      title: 'Проявить заботу',
      question: 'Что вы обычно делаете, когда близкому тяжело?',
      answers: [
        'Слушаю, что случилось',
        'Беру на себя часть дел',
        'Даю время побыть в одиночестве',
      ],
      thanks: [
        'что даёшь мне выговориться',
        'что снимаешь с меня часть нагрузки',
        'что уважаешь мою потребность побыть в тишине',
      ],
      insight:
        'Усилия могут остаться незамеченными, если человек ждал другой помощи. Вспомните случай, когда поддержка пришлась кстати.',
      ask: 'Когда моя забота особенно помогла тебе?',
      plan:
        'Перед тем как помогать, уточним, подходит ли то, что мы хотим сделать. Вечером поблагодарим друг друга за конкретный поступок.',
    },
    en: {
      title: 'Offering care',
      question: 'What do you usually do when someone close is struggling?',
      answers: [
        'Listen to what happened',
        'Take over some chores',
        'Give them time alone',
      ],
      thanks: [
        'letting me talk it out',
        'taking some weight off my shoulders',
        'respecting my need for quiet',
      ],
      insight:
        'Effort can go unnoticed when someone expected a different kind of help. Think of a time when support really worked.',
      ask: 'When did something I did make your day easier?',
      plan: 'Before helping we’ll ask if our idea would work. In the evening we’ll each name one thing we appreciated.',
    },
  },
]
// Код отношений и индекс задают смысл записи. В каждой серии позиции 4 и 10
// представляют запрос и предложение помощи с одинаковым порядком трёх вариантов.
const banks: Record<Kind, Scenario[]> = {
  home: topics,
  couple: topics,
  friends: friendsTopics,
  family: familyTopics,
  work: workTopics,
}
export function topic(index: number, lang: string, kind: Kind): Topic {
  const ru = lang === 'ru'
  const item = banks[kind][index][ru ? 'ru' : 'en']
  if (kind === 'couple' && index === 6) {
    return {
      ...item,
      title: ru ? 'Близость и границы' : 'Affection and boundaries',
      question: ru ? 'Как вам приятнее получить приглашение на свидание?' : 'How would you like to be asked on a date?',
    }
  }
  if (kind === 'couple' && index === 2) {
    return {
      ...item,
      question: ru
        ? 'Когда хочется решить, как провести субботу вдвоём?'
        : 'When would you like to plan a Saturday together?',
    }
  }
  if (kind === 'home' && index === 8) {
    return {
      ...item,
      question: ru
        ? 'С чего хочется начать разговор о переменах дома?'
        : 'Where would you start a conversation about changes at home?',
    }
  }
  return item
}

export function thanksFromMe(kind: Kind, index: number, myAnswer: boolean) {
  return banks[kind][index].thanksForResponse ? myAnswer : !myAnswer
}

export function connects(index: number, code: Trait, kind: Kind) {
  return banks[kind][index].traits.includes(code)
}
export function order(traits: Trait[], kind: Kind) {
  const priority = (i: number) => traits.some((code) => connects(i, code, kind)) ? 0 : 1
  const indices = kind === 'couple'
    ? [4, 10, 2, 6, 5, 3, 9, 8, 7, 0, 1]
    : kind === 'home'
    ? [0, 1, 2, 3, 7, 4, 10, 5, 6, 8, 9]
    : banks[kind].map((_, index) => index)
  return indices.sort((a, b) => priority(a) - priority(b))
}

export function relation(a: Sheet, b: Sheet, index: number, kind: Kind) {
  const left = a.answers[index]
  const right = b.answers[index]
  if (left === null || right === null) { return 'missing' }
  if (left === right) { return 'alike' }
  return banks[kind][index].discuss ? 'talk' : 'different'
}
export function support(giver: Sheet, receiver: Sheet) {
  const offered = giver.answers[10]
  const wanted = receiver.answers[4]
  if (offered === null || wanted === null) { return null }
  return { offered, wanted, match: offered === wanted }
}

// Общие привычки тоже могут оставлять открытые вопросы.
export function reading(a: Sheet, b: Sheet, index: number, lang: string, kind: Kind): Topic {
  const item = topic(index, lang, kind)
  const ru = lang === 'ru'
  if (kind !== 'home' && kind !== 'couple') {
    const plan = agreement(kind, index, lang, a.answers[index], b.answers[index])
    return plan ? { ...item, plan } : item
  }
  const choice = a.answers[index]
  if (choice === null || choice !== b.answers[index]) { return item }
  if (index === 2 && choice === 0) {
    return {
      ...item,
      insight: ru
        ? 'Вы оба любите предвкушать выходной. Чем дольше вы его ждали, тем труднее может быть первым признаться, что хочется отдохнуть дома.'
        : 'You both enjoy looking forward to a day out. The longer you’ve waited, the harder it can be to admit you’d rather stay home.',
      ask: ru
        ? 'Когда мы в последний раз меняли планы без сожалений?'
        : 'When did we last change plans without regrets?',
      plan: ru
        ? 'В четверг выберем маршрут и запасной вариант поближе. За завтраком сверимся, на что у нас хватает сил.'
        : 'On Thursday we’ll pick a route and a shorter alternative. Over breakfast we’ll check how much energy we have.',
    }
  }
  if (index === 2 && choice === 1) {
    return {
      ...item,
      insight: ru
        ? 'Вам легко решиться на прогулку в последний момент. Но если каждый ждёт идеи от другого, свободное утро может пройти в ожидании.'
        : 'Both of you enjoy last-minute plans. If each waits for the other to suggest something, a free morning can slip away.',
      ask: ru ? 'Кто предложит первую идею в эту субботу?' : 'Who will suggest the first idea this Saturday?',
      plan: ru
        ? 'За завтраком каждый предложит одну идею. Если ни одна не увлечёт обоих, отдохнём дома.'
        : 'Over breakfast we’ll each offer one idea. If neither appeals to both of us, we’ll relax at home.',
    }
  }
  if (index === 5 && choice === 0) {
    return {
      ...item,
      insight: ru
        ? 'Дать друг другу тишину вам может быть легко. Сложнее снова начать разговор, когда каждый ждёт первого шага от другого.'
        : 'Giving each other quiet time may be easy. Starting again can be harder when each of you is waiting for the other.',
      ask: ru ? 'Какими словами мы можем вернуться к теме?' : 'What words could help us return to the subject?',
    }
  }
  if (index === 5 && choice === 2) {
    return {
      ...item,
      insight: ru
        ? 'Обоим хочется закончить разговор сейчас. Когда остаётся мало сил, бывает трудно услышать даже близкого человека.'
        : 'You both want to finish the conversation now. When energy runs low, even listening to someone you care about can be difficult.',
      ask: ru
        ? 'Как понять, что кому-то из нас уже трудно слушать?'
        : 'How can we tell when one of us is finding it hard to listen?',
      plan: ru
        ? 'Поговорим по очереди. Перед своим ответом каждый уточнит, правильно ли понял другого. Любой может взять паузу.'
        : 'We’ll take turns and check we understood before replying. Either of us can pause.',
    }
  }
  return item
}

const gifts: Record<Trait, [string, string]> = {
  PAR: [
    'Когда твоя предусмотрительность помогла нам избежать неприятности?',
    'When did your foresight spare us trouble?',
  ],
  SZD: [
    'Когда умение дать мне побыть наедине с собой особенно пригодилось?',
    'When did giving me time alone help most?',
  ],
  SZT: [
    'Какая твоя неожиданная идея стала нашим общим воспоминанием?',
    'Which unexpected idea of yours became a favourite memory?',
  ],
  ANT: ['Что нам удалось изменить благодаря твоей смелости?', 'What did your courage help us change?'],
  BOR: [
    'Когда твоя чуткость помогла мне почувствовать, что меня понимают?',
    'When did you pick up on my mood right away?',
  ],
  HIS: [
    'Когда твой рассказ помог нам снова рассмеяться вместе?',
    'When did a story of yours get us laughing together again?',
  ],
  NAR: ['В какой момент твоя уверенность помогла и мне решиться?', 'When did your confidence help me take a chance?'],
  AVD: ['Когда твой такт помог мне сказать что-то трудное?', 'When did your tact help me say something difficult?'],
  DEP: [
    'Какая твоя повседневная забота часто остаётся без благодарности?',
    'What everyday kindness of yours often goes unthanked?',
  ],
  OBC: [
    'Какая мелочь удалась только потому, что ты о ней помнишь?',
    'Which small thing went well because you remembered it?',
  ],
}
export function appreciation(code: Trait, lang: string) {
  return gifts[code][lang === 'ru' ? 0 : 1]
}
