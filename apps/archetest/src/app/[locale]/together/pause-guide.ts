import type { Copy } from './interaction-scenes'
import type { Insight } from './interactions'
import type { Kind } from './model'
import type { SituationGuide } from './situation-guide'

const examples: Record<Kind, { intro: Copy; start: Copy; reply: Copy }> = {
  couple: {
    intro: [
      'Пауза после спора даёт время собраться с мыслями. Пока оба ждут, молчание легко принять за отдаление. Если оба готовы вернуться к теме, договоритесь об одном коротком сообщении.',
      'A pause after an argument gives you time to gather your thoughts. While you’re both waiting, silence can feel like distance. If you both want to come back to it, agree to start with one short message.',
    ],
    start: [
      'Я напишу к семи. Мне проще начать с одного сообщения.',
      'I’ll text by seven. One message feels like a good start.',
    ],
    reply: ['Давай. Если мне понадобится ещё время, я скажу.', 'Sounds good. If I need more time, I’ll tell you.'],
  },
  friends: {
    intro: [
      'Пауза после неловкой шутки даёт время понять свою реакцию. Друг может принять тишину за обиду. Если оба готовы вернуться к разговору, назначьте короткую сверку наедине.',
      'A pause after an awkward joke gives you time to work out how you felt. A friend might read the silence as hurt. If you both want to talk again, arrange a quick private check-in.',
    ],
    start: [
      'Я напишу тебе в личку к шести. Начну с той шутки.',
      'I’ll message you privately by six. I’ll start with the joke.',
    ],
    reply: [
      'Давай в личке. Если к шести не смогу, отвечу позже.',
      'Let’s keep it private. If I’m busy at six, I’ll reply later.',
    ],
  },
  family: {
    intro: [
      'Пауза после непрошеного совета даёт время обдумать свои планы. Тишина может показаться отказом от общения. Если оба готовы поговорить, заранее выберите одну тему.',
      'A pause after unsolicited advice gives you time to think about your plans. Silence can feel like a wish to stop talking altogether. If you both want to talk, pick one topic first.',
    ],
    start: [
      'Я позвоню завтра к обеду. Хочу сначала рассказать, как всё прошло.',
      'I’ll call by lunchtime tomorrow. I’d like to start by telling you how it went.',
    ],
    reply: [
      'Давай, я выслушаю. Если захочешь услышать мой совет, скажи.',
      'Sure, I’ll listen. If you’d like my advice, just ask.',
    ],
  },
  home: {
    intro: [
      'Пауза в бытовом споре помогает сбавить тон. Пока вопрос открыт, тишина может выглядеть как отказ помочь. Если оба готовы вернуться к теме, начните с одного дела.',
      'A pause in a household argument can help things cool down. While a chore is unresolved, silence can look like a refusal to help. If you both want to revisit it, start with one task.',
    ],
    start: [
      'Я подойду после ужина. Давай сверим, кто освободит стол на завтра.',
      'I’ll come find you after dinner. Let’s work out who’ll clear the table for tomorrow.',
    ],
    reply: [
      'После ужина подойдёт. Если не успеем, выберем время на завтра.',
      'After dinner works. If we run out of time, let’s pick a time tomorrow.',
    ],
  },
  work: {
    intro: [
      'Пауза после замечаний помогает их обдумать. Без обновления коллеги могут решить, что срок под угрозой. Если оба готовы продолжить, назначьте сверку по одной правке.',
      'A pause after feedback gives you time to review it. Without an update, colleagues may assume the deadline is at risk. If you both want to continue, arrange to check one edit.',
    ],
    start: [
      'Я оставлю комментарий к трём. Начну с заголовка.',
      'I’ll leave a comment by three. I’ll start with the headline.',
    ],
    reply: [
      'Посмотрю комментарий. Если нужна ещё правка, отмечу одну самую важную.',
      'I’ll look at the comment. If we need another edit, I’ll flag the most important one.',
    ],
  },
}

const boundaries: { title: Copy; text: Copy }[] = [
  {
    title: ['Если просят остановиться', 'When asked to stop'],
    text: [
      'На «Стоп» ответьте «Хорошо, остановлюсь» и сразу прекратите действие и расспросы. Оставьте и уговоры. Если прозвучало «Не пиши, я выйду на связь», не пишите и оставьте инициативу попросившему. Позже, если общение возобновилось, причину можно объяснить только по желанию.',
      'If you hear “Stop,” say “Okay, I’ll stop” and stop the activity and the questions immediately. Drop any attempts to persuade them. If they say “Don’t message me, I’ll reach out,” don’t message them. Let the person who asked make the first move. If you reconnect later, they can explain only if they want to.',
    ],
  },
  {
    title: ['Если пока нет срока', 'When timing is uncertain'],
    text: [
      'Достаточно сказать «Пока не знаю, когда смогу». Если вы уже обещали выйти на связь и это по-прежнему уместно, к сроку можно сообщить, что нужно больше времени. Если срок уже прошёл, тот, кто обещал, может один раз предложить новое время. Другой может перестать ждать. Новая просьба не писать отменяет прежнюю договорённость о связи.',
      '“I don’t know yet when I’ll be ready” is enough. If you already promised to check in and contact is still welcome, you can say by the agreed time that you need longer. If you missed it, you can offer one new time. The other person can stop waiting. A new request for no contact overrides the earlier plan to check in.',
    ],
  },
  {
    title: ['Если стало ясно позже', 'When it becomes clear later'],
    text: [
      'Дискомфорт можно заметить только потом. Если хочется пересмотреть решение, скажите «Теперь понимаю, что мне это не подходит». Если почувствовали дискомфорт сразу и решили терпеть, можно остановиться сейчас. Если уступили после уговоров, можно отозвать согласие. У каждого есть право на паузу, отказ и пересмотр.',
      'You might notice discomfort only later. If you want to change your decision, try “I’ve realised this doesn’t work for me.” If you felt uneasy and decided to put up with it, you can stop now. If you gave in after being pressed, you can withdraw your agreement. Either person can pause, say no or change their mind.',
    ],
  },
  {
    title: ['Если стало тише', 'When things go quiet'],
    text: [
      'В тишине бывает удобно заниматься каждый своим. Если заметили перемену, назовите её и один раз предложите паузу. «Мы притихли. Хочешь сделать перерыв?» Причина остаётся неизвестной, пока человек сам её не назовёт.',
      'Sometimes it feels good to do your own things in silence. If you notice a change, you can offer a break once. “We’ve gone quiet. Would you like a break?” The reason may remain unclear until the person chooses to share it.',
    ],
  },
]

const retry: Record<Kind, Copy> = {
  couple: [
    'Если сверка уже несколько раз срывалась без предупреждения, попробуйте одно изменение. Тот, кто обещал написать, сообщает о переносе до срока. После этого каждый решает, готов ли продолжить.',
    'If you’ve missed several check-ins without notice, try one change. Whoever promised to text sends an update before the agreed time. Each person then decides whether to continue.',
  ],
  friends: [
    'Если договорённая встреча снова срывается без предупреждения, тот, кто переносит, пишет об этом до встречи. Каждый решает, готов ли договориться ещё раз.',
    'If plans keep falling through without notice, whoever needs to cancel sends a message before the meeting. Each person decides whether to try making plans again.',
  ],
  family: [
    'Если при каждом звонке снова дают советы без спроса, попробуйте одну перемену. Сначала спросите «Хочешь услышать моё мнение?» Если человек ответит «нет», оставьте тему.',
    'If unsolicited advice comes up on every call, try one change. Start by asking “Would you like my take?” If they say no, drop the subject.',
  ],
  home: [
    'Если разговор о делах снова срывается из-за напоминаний в последний момент, попробуйте одно изменение. Запишите в общем списке, кто берёт одно дело на завтра.',
    'If talks about chores keep breaking down over last-minute reminders, try one change. Put one task and who’ll do it tomorrow on your shared list.',
  ],
  work: [
    'Если сроки несколько раз прошли без обновления, ответственный отмечает перенос в общем документе до срока. При просьбе не писать используйте согласованный порядок передачи работы.',
    'If deadlines have passed repeatedly without an update, the person responsible records any change in the shared document before the deadline. If they’ve asked not to be messaged, follow the agreed handover process.',
  ],
}

export function pauseMatch(row: Insight): boolean {
  const axes = [row.left.code, row.right.code]
  switch (row.theme) {
    case 'contact':
      return axes.some((code) => code === 'AVD' || code === 'ALX' || code === 'SZD')
    case 'space':
      return axes.some((code) => code === 'SZD' || code === 'ASD')
    case 'feedback':
      return axes.includes('AVD') && axes.includes('DIR')
    case 'trust':
      return axes.includes('PAR') && axes.includes('SZD')
    case 'decision':
      return axes.some((code) => code === 'DEP' || code === 'KAN')
    default:
      return false
  }
}

export function pauseGuide(kind: Kind, lang: string, host: boolean, active?: Insight): SituationGuide {
  const index = lang === 'ru' ? 0 : 1
  const { intro, start, reply } = examples[kind]
  const details = boundaries.map(({ title, text }) => ({ title: title[index], text: text[index] }))
  details.push({
    title: index === 0 ? 'Если попытки не помогают' : 'When attempts keep failing',
    text: retry[kind][index],
  })
  if (
    active && pauseMatch(active)
    && [active.left, active.right, active.extraLeft, active.extraRight].some((point) => point?.code === 'ALX')
  ) {
    details.push(
      index === 0
        ? {
          title: 'Если трудно подобрать слова',
          text: 'Можно начать с наблюдения. «Я всё ещё думаю о нашем разговоре. Пока подбираю слова».',
        }
        : {
          title: 'When words are hard to find',
          text:
            'Start with something you know. “I’m still thinking about our conversation. I’m still finding the words.”',
        },
    )
  }
  // Роли относятся к примеру и меняются вместе с точкой зрения, независимо от осей.
  const quote = (copy: Copy) => index === 0 ? '«' + copy[0] + '»' : '“' + copy[1] + '”'
  return {
    title: index === 0 ? 'Пауза и возвращение' : 'Pausing and reconnecting',
    intro: intro[index],
    mine: quote(host ? start : reply),
    theirs: quote(host ? reply : start),
    details,
  }
}
