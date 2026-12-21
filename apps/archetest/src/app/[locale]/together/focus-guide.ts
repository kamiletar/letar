import type { Copy } from './interaction-scenes'
import type { Insight } from './interactions'
import type { Kind } from './model'
import type { SituationGuide } from './situation-guide'

const lines: Record<Kind, [Copy, Copy]> = {
  couple: [
    ['«Макет готов! Сфотографирую, покажу потом».', '“The model is finished! I’ll take a photo to show you later.”'],
    [
      '«После репетиции зайду посмотреть. Покажешь, как открывается крыша?»',
      '“I’ll come by after rehearsal. Will you show me how the roof opens?”',
    ],
  ],
  home: [
    [
      '«Нашлась краска для кухни! Оставлю образцы на столе».',
      '“I found some paint for the kitchen! I’ll leave the samples on the table.”',
    ],
    [
      '«Закончу звонок и подойду. Посмотрим цвета у окна?»',
      '“I’ll come over after my call. Shall we look at the colours by the window?”',
    ],
  ],
  friends: [
    [
      '«Получилось снять звёзды! Сохраню кадр до нашей встречи».',
      '“I got a shot of the stars! I’ll save it for when we meet.”',
    ],
    [
      '«Я пока на занятии. Напишу, когда освобожусь. Хочу увидеть снимок».',
      '“I’m in class. I’ll text you afterwards. I’d love to see the photo.”',
    ],
  ],
  family: [
    [
      '«Нашлось фото нашего старого дома! Отложу его до вечера».',
      '“I found a photo of our old house! I’ll keep it for this evening.”',
    ],
    [
      '«Сейчас шью. Вечером позвоню, хочу узнать, кто на крыльце».',
      '“I’m sewing. I’ll call tonight. I’d love to know who’s on the porch.”',
    ],
  ],
  work: [
    [
      '«Есть идея для афиши! Оставлю эскиз в папке. С ответом не спеши».',
      '“I have an idea for the poster! I’ll save a sketch in the folder. No rush.”',
    ],
    [
      '«Сверяю смету. В три открою эскиз и напишу тебе».',
      '“I’m checking the budget. I’ll open the sketch at three and message you.”',
    ],
  ],
}

// Из уже доступного пересечения берём только тему вопроса. Роли в примере можно поменять.
function focusQuestion(row: Insight): Copy | undefined {
  const codes = [row.left.code, row.right.code]
  if (row.theme === 'space' || codes.includes('SZD')) {
    return [
      'Когда каждому приятно молча заниматься своим, а когда хочется приглашения поговорить?',
      'When do you each enjoy working quietly side by side, and when would you welcome a chat?',
    ]
  }
  if (row.theme === 'pace' || codes.includes('INA') || codes.includes('HYI')) {
    return [
      'Что помогает каждому вернуться к прерванному делу? Попробуйте записать ближайший шаг до разговора.',
      'What helps each of you pick up where you left off? Try jotting down the next step before you talk.',
    ]
  }
  if (codes.includes('HIS') || (row.theme === 'feedback' && (codes.includes('HUM') || codes.includes('NAR')))) {
    return [
      'Как вы даёте друг другу понять, что цените старания? Попробуйте назвать одну удачную деталь.',
      'How can you show each other you noticed the effort? Try naming one detail that worked well.',
    ]
  }
  return undefined
}

export function focusMatch(row: Insight): boolean {
  return focusQuestion(row) !== undefined
}

export function focusGuide(kind: Kind, lang: string, host: boolean, active?: Insight): SituationGuide {
  const ru = lang === 'ru'
  const index = ru ? 0 : 1
  const [author, listener] = lines[kind]
  const work = kind === 'work'
  const details: SituationGuide['details'] = [
    {
      title: ru ? 'Сейчас или позже' : 'Now or later',
      text: ru
        ? 'Можно заметить, что другой занят, и всё же не суметь отложить своё дело. Если удобно прерваться, скажите «Показывай сейчас!» Если вас просили о тишине, не пишите.'
        : 'You might notice how busy someone is and still be unable to pause your own work. If a break is welcome, say “Show me now!” If they asked for quiet, don’t message them.',
    },
    {
      title: ru ? 'Когда оба заняты' : 'When both are busy',
      text: work
        ? ru
          ? 'Сохраните эскиз без уведомления до встречи. Если на афише неверная дата и тираж уходит в печать, подайте условленный сигнал.'
          : 'Save the idea without sending a notification. If you’re both busy, review it at the meeting. If the date is wrong and printing is about to start, use your agreed signal.'
        : ru
        ? 'Оставьте себе заметку. Можно помочь молча, например поставить рядом воду. Если у двери уже ждёт такси, подайте условленный сигнал.'
        : 'If you’re both busy, jot down a note for yourself. You can quietly bring a glass of water. If the taxi is already outside, use your agreed signal.',
    },
    {
      title: ru ? 'Как откликнуться' : 'How to respond',
      text: ru
        ? 'Иногда достаточно вместе порадоваться. «Здорово, что получилось!» Для этого не нужно разбираться в теме. Если любопытно, спросите «Как это устроено?»'
        : 'Sometimes a cheer is enough. “You did it!” You don’t need to be an expert to care. If you’re curious, ask “How does it work?”',
    },
    {
      title: ru ? 'Обсудить или сделать вместе' : 'Talk or create together',
      text: work
        ? ru
          ? '«Нужен отзыв о шрифте? Или вместе сделаем второй вариант?» До согласия автора оставьте эскиз как есть.'
          : '“Would you like feedback on the typeface? Or shall we make another version together?” Wait for the author’s go-ahead before editing.'
        : ru
        ? '«Хочешь обсудить детали или вместе придумать продолжение?» Можно отказаться от обоих вариантов. В другой раз сами спросите, как продвигается дело.'
        : '“Want to talk through the details or come up with the next part together?” Either offer can be declined. Another day, ask how it’s going.',
    },
    {
      title: ru ? 'Что изменилось' : 'What has changed?',
      text: work
        ? ru
          ? 'Тишина во время сверки может быть привычной. Один поздний ответ мало что говорит об интересе. Если и после сверки идеи регулярно остаются без отклика, спросите «Где и когда удобнее обсуждать эскизы?»'
          : 'Quiet during a budget check may be normal. One late reply tells you little about interest. If ideas regularly go unanswered even after the check, ask “Where and when would you like to discuss sketches?”'
        : ru
        ? 'Молчать за делом бывает привычно. Поздний ответ, день без рассказов или неожиданная уступчивость сами по себе не доказывают отчуждения. Если и после работы вы всё реже общаетесь, спросите «Как тебе сейчас удобнее общаться?»'
        : 'Quiet may be normal at work. A late reply, a day without stories or unusually quick agreement alone can’t tell you someone is pulling away. If you keep talking less after work too, ask “How would you like to stay in touch?”',
    },
  ]
  const question = active && focusQuestion(active)
  if (question) {
    details.push({ title: ru ? 'Что проверить вдвоём' : 'A question for both', text: question[index] })
  }
  return {
    title: ru ? 'Как разделить радость' : 'Sharing good news',
    intro: work
      ? ru
        ? 'Свежая идея может избавить от лишних правок. Но если прервать сверку цифр, легко пропустить ошибку.'
        : 'A fresh idea could save a round of edits. Interrupting a budget check could mean missing an error.'
      : ru
      ? 'Короткий перерыв может порадовать обоих. Если легко сбиться, сохраните находку на потом. В следующий раз можно поменяться ролями.'
      : 'A break can brighten the day for both of you. If it’s easy to lose your place, save the discovery for later. Next time, try swapping roles.',
    mine: host ? author[index] : listener[index],
    theirs: host ? listener[index] : author[index],
    details,
  }
}
