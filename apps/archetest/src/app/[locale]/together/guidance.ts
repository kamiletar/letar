import type { Contact, Trait } from './model'
import { pairReadings } from './pair-readings'

export function pairReading(a: Trait, b: Trait, lang: string) {
  const row = pairReadings[`${a}-${b}`] ?? pairReadings[`${b}-${a}`]!
  return lang === 'ru' ? { plus: row[0], risk: row[1] } : { plus: row[2], risk: row[3] }
}

const steps: Record<Trait, [string, string]> = {
  PAR: [
    'Отделите наблюдение от догадки. «Я заметил паузу. Тебе нужно время или есть сомнение?»',
    'Check a guess. “I noticed a pause. Do you need time or have a concern?”',
  ],
  SZD: [
    'Обозначьте паузу и поставьте себе напоминание. «Хочу подумать. До восьми напишу пару слов».',
    'Set a reminder before taking space. “I need to think. I’ll text by eight.”',
  ],
  SZT: [
    'Предложите одну пробу. «Это пока идея. Попробуем на десять минут и решим?»',
    'Offer a small experiment. “Just an idea. Could we try it for ten minutes and decide?”',
  ],
  ANT: [
    'Перед действием дождитесь ответа. «Могу взять первый шаг на себя. Тебе подходит?»',
    'Wait for an answer before acting. “I can take the first step. Would that suit you?”',
  ],
  BOR: [
    'Сначала проверьте, как вы поняли другого. «Кажется, тебя это задело. Хочешь, я послушаю?»',
    'Check what you heard. “That sounded painful. Would you like me to listen?”',
  ],
  HIS: [
    'Скажите главное одной фразой и уступите слово. «Мне это важно. Как ты это видишь?»',
    'Make one point and leave room. “This matters to me. How do you see it?”',
  ],
  NAR: [
    'До выбора цели спросите о приоритете другого. «Что тебе важно сохранить в этом плане?»',
    'Ask about the other priority first. “What matters most to you in this plan?”',
  ],
  AVD: [
    'Заранее сохраните короткий ответ. «Мне трудно сказать сразу. Могу ответить сообщением?»',
    'Save a short reply in advance. “It’s hard to say this out loud. Could I text you?”',
  ],
  DEP: [
    'Назовите своё желание до уступки. «Мне удобнее вечером. А тебе когда?»',
    'Name your preference before adapting. “Evenings work for me. When suits you?”',
  ],
  OBC: [
    'Назовите один критерий и оставьте выбор способа другому. «Мне важно успеть до пятницы. Как тебе удобнее?»',
    'Set one condition and leave the method open. “Friday matters to me. How would you like to do it?”',
  ],
}
export function stepFor(code: Trait, lang: string) {
  return steps[code][lang === 'ru' ? 0 : 1]
}

export function reconnect(me: Contact, other: Contact | undefined, lang: string) {
  const tr = (ru: string, en: string) => lang === 'ru' ? ru : en
  if (me === 'space') {
    return tr(
      'Сохраните короткую фразу на случай паузы. «Мне нужна тишина без напоминаний. Когда смогу, дам знать».',
      'Keep a short reply ready. “I need quiet without reminders. I’ll reach out when I can.”',
    )
  }
  if (other === 'space') {
    return tr(
      'Пока идёт пауза, не пишите повторно. Оставьте заметку для себя и займитесь своими планами.',
      'Avoid follow-ups during the break. Save a note for yourself and carry on with your plans.',
    )
  }
  if (me === 'initiate') {
    if (other === 'initiate') {
      return tr(
        'Кто первым готов, пишет один раз. Если сообщение уже пришло, ответьте на него. «Давай начнём с одной темы?»',
        'Whoever is ready first sends one message. If one arrived, reply to it. “Could we start with one topic?”',
      )
    }
    return tr(
      'В условленное время отправьте одно сообщение. «Я рядом. Удобнее переписываться, поговорить позже или пока пауза?»',
      'At the agreed time send one message. “I’m here. Text, talk later, or take more time?”',
    )
  }
  if (me === 'message' && other === 'initiate') {
    return tr(
      'Заранее сохраните ответ в заметках. На первое сообщение можно ответить одним знаком — «+» для переписки или «⏸» для паузы.',
      'Save a reply in advance. Answer their message with “+” for text or “⏸” for a pause.',
    )
  }
  if (me === 'message') {
    return tr(
      'Поставьте личное напоминание на согласованное время. Подготовьте ответ «+» или «⏸» заранее. В назначенный час оба отправляют знак, даже если чат пуст.',
      'Set your own reminder for the agreed time. Prepare “+” or “⏸”. Both send a signal at that time even if the chat is empty.',
    )
  }
  return tr(
    'В спокойный момент предложите точное время. «Завтра в 19:00 обменяемся сообщениями?» После подтверждения поставьте напоминание.',
    'Agree on a time while calm. “Could we text tomorrow at 7?” Set a reminder once confirmed.',
  )
}
export function contactAgreement(a: Contact, b: Contact, lang: string) {
  const tr = (ru: string, en: string) => lang === 'ru' ? ru : en
  const choices = [a, b]
  if (choices.includes('space')) {
    return tr(
      'Если кто-то просит тишины, не пишем снова. Каждый продолжает свои дела. Возвращаемся к разговору только по взаимному желанию.',
      'When either asks for quiet we stop messaging and carry on with our plans. We resume only if both want to.',
    )
  }
  if (a === 'initiate' && b === 'initiate') {
    return tr(
      'Кто первым готов, пишет один раз. Если через 20 минут ответа нет, продолжаем свои дела. В конце недели сверим, удалось ли вернуться к теме.',
      'Whoever is ready first sends one message. After 20 minutes without a reply we carry on. At the end of the week we check if we reconnected.',
    )
  }
  if (choices.includes('initiate')) {
    return tr(
      'Назначим время. Кто вызвался начать, пишет один раз. Второму достаточно ответить «+» или «⏸». Через 20 минут без ответа перестаём ждать.',
      'Set a time. The volunteer sends one message. The other replies “+” or “⏸”. After 20 minutes without a reply we stop waiting.',
    )
  }
  return tr(
    'Ставим два личных напоминания на одно время. Даже если чат пуст, каждый отправляет «+» или «⏸». Без двух плюсов откладываем разговор.',
    'Set two personal reminders for the same time. Even in an empty chat we each send “+” or “⏸”. Unless both send “+”, we pause.',
  )
}
const replies: Record<Trait, [string, string]> = {
  PAR: [
    'Предложите предел проверок. «Что нужно узнать, чтобы мы могли решить сегодня?»',
    'Limit checks. “What would we need to know to decide today?”',
  ],
  SZD: [
    'Поставьте своё напоминание. «Если оба будем молчать, в восемь отправим по одному знаку?»',
    'Set your own reminder. “If we’re both quiet, shall we each send a signal at eight?”',
  ],
  SZT: [
    'Выберите одну из идей для пробы. «Как поймём через десять минут, что стоит продолжать?»',
    'Pick one idea to test. “After ten minutes, how will we know whether to continue?”',
  ],
  ANT: [
    'Сначала разделите действия. «Ты берёшь билеты, а я уточняю время. Подходит?»',
    'Split the actions first. “You take tickets and I check times. Sound okay?”',
  ],
  BOR: [
    'Назовите одну свою потребность. «Мне сейчас нужно немного тишины. А тебе?»',
    'Name your own need. “I need some quiet right now. What about you?”',
  ],
  HIS: [
    'Коротко перескажите услышанное. «Я понял главное? Теперь можно мне поделиться?»',
    'Reflect what you heard. “Did I get the main point? Can I share something now?”',
  ],
  NAR: [
    'Предложите по очереди выбирать общее дело. «Сегодня твоя идея, в следующий раз моя?»',
    'Take turns choosing. “Your idea today, mine next time?”',
  ],
  AVD: [
    'Дайте ответить без давления. «Можно написать завтра. Мне подходит и отказ».',
    'Make space for a reply. “Tomorrow is fine. It’s okay to say no.”',
  ],
  DEP: [
    'Предложите назвать варианты одновременно. «Давай каждый запишет, что выбрал бы сам».',
    'Suggest choosing at the same time. “Let’s each write down what we’d choose on our own.”',
  ],
  OBC: [
    'Сверьте критерии до начала. «Если к пятнице всё на месте, можно уже не переделывать?»',
    'Check criteria first. “If everything is in place by Friday, can we call it done?”',
  ],
}
export function replyFor(code: Trait, lang: string) {
  return replies[code][lang === 'ru' ? 0 : 1]
}
