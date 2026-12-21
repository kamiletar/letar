import type { Copy } from './interaction-scenes'
import type { Insight } from './interactions'
import type { Kind } from './model'
import type { SituationGuide } from './situation-guide'

const lines: Record<Kind, [Copy, Copy]> = {
  couple: [
    [
      '«В пятницу до обеда я напишу, даже если даты отпуска ещё не подтвердят».',
      '“I’ll text you by noon on Friday even if my leave dates are still up in the air.”',
    ],
    [
      '«До пятницы оставлю обе недели свободными. Потом решим, когда ехать».',
      '“I’ll keep both weeks open until Friday. Then we can decide when to go.”',
    ],
  ],
  home: [
    [
      '«В пятницу до обеда я напишу, даже если время подачи машины ещё неизвестно».',
      '“I’ll text you by noon on Friday even if we still don’t have a time for the van.”',
    ],
    [
      '«Тогда до пятницы не буду звать друзей помочь с переездом».',
      '“Then I’ll wait until Friday to ask our friends to help us move.”',
    ],
  ],
  friends: [
    [
      '«В пятницу до обеда я напишу, даже если билетов ещё нет в продаже».',
      '“I’ll text you by noon on Friday even if tickets aren’t on sale yet.”',
    ],
    ['«Хорошо, до пятницы не буду строить других планов на вечер».', '“OK, I’ll keep that evening free until Friday.”'],
  ],
  family: [
    [
      '«В пятницу до обеда я позвоню, даже если расписания поездов ещё нет».',
      '“I’ll call by noon on Friday even if the train timetable isn’t out yet.”',
    ],
    [
      '«Тогда в пятницу обсудим, кто сможет встретить вас на вокзале».',
      '“Then on Friday we can talk about who can meet you at the station.”',
    ],
  ],
  work: [
    [
      '«В пятницу до обеда я обновлю задачу, даже если типография ещё не ответит».',
      '“I’ll update the task by noon on Friday even if the printer hasn’t replied.”',
    ],
    [
      '«Тогда в пятницу проверю задачу и решу, когда отправлять макет».',
      '“I’ll check the task on Friday and decide when to send the artwork.”',
    ],
  ],
}

function careQuestion(row: Insight): Copy | undefined {
  const codes = [row.left.code, row.right.code]
  if (row.theme === 'trust' && !codes.includes('SZD')) {
    return [
      'Что каждый считает обещанием? Сверьте, к какому часу ждёте новостей и когда нужен сам результат. Шкалы не покажут, сдержит ли человек слово.',
      'What did each of you understand was promised? Compare when you expect news and when you need the result. The scales can’t tell you who will keep a promise.',
    ]
  }
  if (row.theme === 'decision' && (codes.includes('KAN') || codes.includes('DEP') || codes.includes('ANT'))) {
    return [
      'Кто может изменить план? Проверьте, что каждый вправе отказаться от новой задачи и предложить свой вариант.',
      'Who can change the plan? Check that either of you can turn down a new task and suggest another option.',
    ]
  }
  if (row.theme === 'feedback' && (codes.includes('HUM') || codes.includes('NAR'))) {
    return [
      'Чью подготовку легко не заметить? Назовите по одному делу, которое сберегло другому время.',
      'Whose preparation is easy to miss? Take turns naming one thing the other did that saved you time.',
    ]
  }
  if (row.theme === 'pace' && (codes.includes('OBC') || codes.includes('INA'))) {
    return [
      'Как обойтись без череды напоминаний? Пусть тот, кто взял дело, сам выберет способ помнить о сроке.',
      'How could you avoid repeated reminders? Let the person taking on the task choose how to remember the deadline.',
    ]
  }
  return undefined
}

export function careMatch(row: Insight): boolean {
  return careQuestion(row) !== undefined
}

export function careGuide(kind: Kind, lang: string, host: boolean, active?: Insight): SituationGuide {
  const ru = lang === 'ru'
  const index = ru ? 0 : 1
  const [promised, waiting] = lines[kind]
  const work = kind === 'work'
  const details: SituationGuide['details'] = [
    {
      title: ru ? 'Если ответа пока нет' : 'Still waiting for an answer',
      text: ru
        ? 'Если в пятницу до обеда вы сообщили «Новостей пока нет», обещание выполнено. Договаривались выйти на связь. Для результата нужен отдельный срок.'
        : '“No news yet” by noon on Friday keeps the promise to check in. Agree separately on when you need the result.',
    },
    {
      title: ru ? 'Если меняется срок' : 'If the time changes',
      text: work
        ? ru
          ? 'Кто взял задачу, заранее предлагает посильный срок. «Сегодня не успеваю. Обновлю задачу в понедельник в десять. Такой срок подойдёт?»'
          : 'The person who took the task proposes a realistic time in advance. “I can’t make it today. Would an update on Monday at ten work?”'
        : ru
        ? 'Если связь по-прежнему уместна, тот, кто обещал, заранее предлагает новый срок. «Сегодня не успеваю. Могу в субботу в десять. Тебе удобно?»'
        : 'If contact is still welcome, the person who promised to check in suggests a new time in advance. “I can’t make it today. Does Saturday at ten work for you?”',
    },
    {
      title: ru ? 'Если срок прошёл' : 'After a missed check-in',
      text: ru
        ? 'Если один раз забыли, можно извиниться и поставить себе напоминание. Если случилось непредвиденное, дайте знать при первой возможности. Предложите срок и соблюдите его.'
        : 'If you forgot once, apologise and set your own reminder. If something unexpected came up, get in touch when you can. Offer a time and follow through.',
    },
    {
      title: ru ? 'Если приходится напоминать' : 'If you keep having to ask',
      text: ru
        ? 'Если сроки проходят без вестей раз за разом, за делом приходится следить тому, кто ждёт. У него есть право пересмотреть договорённость. «Не хочу следить за сроками за двоих. Давай поделим дела заново».'
        : 'After repeated missed updates, the person waiting ends up tracking the task. They can reopen the agreement. “I can’t keep track for both of us. Let’s split the work differently.”',
    },
    {
      title: work
        ? ru ? 'Передача задачи' : 'A clear handoff'
        : ru
        ? 'Что легко упустить'
        : 'The work behind the scenes',
      text: work
        ? ru
          ? '«Спасибо за сверку размеров. Я могу взять переписку с типографией. Передашь мне контакты?» После согласия запишите в задаче, кто ведёт переписку и кто утверждает макет.'
          : '“Thanks for checking the dimensions. Can I take over the emails with the printer?” Once agreed, record who handles the emails and who approves the artwork.'
        : kind === 'home'
        ? ru
          ? '«Спасибо за все звонки перевозчикам. Я возьму на себя коробки и договорюсь, где их забрать». Позже поменяйтесь делами, если так легче.'
          : '“Thanks for spending the morning looking for a van. I’ll find boxes and arrange to collect them.” Swap jobs later if that helps.'
        : ru
        ? '«Спасибо за все звонки. Давай я проверю варианты и сообщу, что есть?» Если договорились, вернитесь с ответом без напоминания.'
        : '“Thanks for making all those calls. Shall I check what’s available and let you know?” If you agree, follow up without waiting to be asked.',
    },
    {
      title: ru ? 'Если оба устали' : 'If you’re both tired',
      text: work
        ? ru
          ? 'Выберите одно срочное дело, перенесите остальное и попросите коллегу подменить вас до конца дня. Завтра заново сверьте нагрузку обоих.'
          : 'Pick one urgent task, postpone the rest and ask a colleague to cover until the end of the day. Check both workloads again tomorrow.'
        : ru
        ? 'Назовите, на что у каждого есть силы сегодня. Выберите одно срочное дело, отложите остальное или попросите помощи у близких. Завтра можно заново обсудить, кому что по силам.'
        : 'Say what each of you can manage today. Pick one urgent task, postpone the rest or ask someone else for help. Tomorrow you can revisit how much each of you can do.',
    },
  ]
  const question = active && careQuestion(active)
  if (question) {
    details.push({ title: ru ? 'Что проверить вдвоём' : 'A question for both', text: question[index] })
  }
  return {
    title: ru ? 'Обещания и взаимная забота' : 'Promises and shared care',
    intro: ru
      ? 'Когда ясно, кто и когда сообщит новости, легче строить планы. Иначе один может ждать сообщения, а другой — готового решения.'
      : 'Knowing who will check in helps you both plan. One of you may expect an update while the other expects a decision by the same time.',
    mine: host ? promised[index] : waiting[index],
    theirs: host ? waiting[index] : promised[index],
    details,
  }
}
