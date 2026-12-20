import type { PersonalityTypeCode as Code } from '../_data/personality-types'
import { type Copy, pauseScenes, type Theme } from './interaction-scenes'
import type { Kind } from './model'

export interface Rule {
  axes: [Code, Code]
  theme: Theme
  title: Copy
  plus: Copy
  risk: Copy
  first: Copy
  second: Copy
}

// Порядок действий соответствует шкалам в axes. При чтении с другой стороны меняем их местами.
export function rulesFor(kind: Kind): Rule[] {
  const pause = pauseScenes[kind]
  return [
    {
      axes: ['AVD', 'AVD'],
      theme: 'contact',
      title: ['Когда оба ждут первого шага', 'When both wait for the first move'],
      plus: ['Оба можете дать друг другу время подобрать слова.', 'You can give each other time to find words.'],
      risk: [
        'Оба могут бояться неудачно начать разговор. Каждый ждёт сигнала, пауза растёт, и к теме разговора добавляется неловкость из-за молчания.',
        'Both may worry about a false start. Each waits for a sign, and the silence itself becomes awkward to explain.',
      ],
      first: [
        'Поставьте напоминание и отправьте короткое «Я хочу продолжить, давай начнём с переписки», даже если чат пока пуст.',
        'Set a reminder and send “I want to continue. Let’s start by text” even if the chat is quiet.',
      ],
      second: [
        'Если сообщение уже пришло, начните с «Спасибо, что написал. Я здесь».',
        'If a message has arrived, start with “Thanks for reaching out. I’m here.”',
      ],
    },
    {
      axes: ['AVD', 'DIR'],
      theme: 'feedback',
      title: pause.title,
      risk: pause.risk,
      first: pause.quiet,
      second: pause.direct,
      plus: [
        'Ясная формулировка помогает понять, о чём именно нужно поговорить. Время на ответ помогает выбрать слова.',
        'A clear point makes the topic easier to identify. Time to reply helps the other person choose words.',
      ],
    },
    {
      axes: ['AVD', 'OBC'],
      theme: 'feedback',
      title: ['Когда трудно показать незавершённое', 'When sharing unfinished work feels risky'],
      plus: [
        'Чёткие критерии помогают заранее понять, какие замечания возможны.',
        'Clear criteria make feedback more predictable.',
      ],
      risk: [
        'Много правок сразу может восприниматься как провал. Следующую версию хочется спрятать до идеала, а отсутствие новостей вызывает новые проверки.',
        'A long edit list can feel like failure. Delaying until everything is perfect can invite more checks.',
      ],
      first: [
        'Покажите маленький фрагмент и назовите, в чём нужна проверка. «Посмотри пока только начало».',
        'Share a small piece. “Please check just the first section for now.”',
      ],
      second: [
        'Выберите одну необходимую правку и назовите, что уже подходит. «Основа готова, осталось сверить дату».',
        'Pick one essential change and name what works. “The structure is ready. Just check the date.”',
      ],
    },
    {
      axes: ['AVD', 'DEP'],
      theme: 'contact',
      title: ['Когда оба стараются не мешать', 'When both try to stay out of the way'],
      plus: [
        'Оба можете бережно отнестись к отказу и оставить другому выбор.',
        'You can both respect a refusal and leave room for choice.',
      ],
      risk: [
        'Одному трудно решиться на первый шаг, другой ждёт подсказки, чтобы подстроиться. Каждый может принять ожидание за отсутствие интереса.',
        'One hesitates to reach out while the other waits for a cue to adapt. Both may mistake waiting for lack of interest.',
      ],
      first: [
        'Дайте короткий сигнал. «Я хочу вернуться к теме, но мне трудно начать».',
        'Send a brief signal. “I want to come back to this but starting is hard.”',
      ],
      second: [
        'Предложите удобное вам время первым. «Я свободен вечером. Можем просто обменяться сообщениями».',
        'Offer a time that works for you. “I’m free tonight. We could just text.”',
      ],
    },
    {
      axes: ['AVD', 'HIS'],
      theme: 'contact',
      title: ['Когда нужен знак внимания', 'When a sign of interest matters'],
      plus: [
        'Явное приглашение помогает начать разговор, а бережный ответ позволяет говорить о сложном.',
        'An explicit invitation can open the conversation and a careful reply can make difficult things easier to say.',
      ],
      risk: [
        'Один обдумывает, как ответить, другой ждёт живой реакции. Повторные попытки получить отклик могут продлить молчание.',
        'One is weighing a reply while the other wants visible engagement. Repeated bids for a response can prolong silence.',
      ],
      first: [
        'Отметьте сообщение сразу, если можете. «Вижу, мне важно, отвечу позже».',
        'Acknowledge the message if you can. “I see this. It matters to me. I’ll reply later.”',
      ],
      second: [
        'Попросите один короткий сигнал и дайте время. «Поставь плюс, если прочитал. Обсудим позже».',
        'Ask for a brief sign and allow time. “Send a plus when you see this. We can talk later.”',
      ],
    },
    {
      axes: ['SZD', 'HIS'],
      theme: 'space',
      title: ['Своя тишина и общее время', 'Quiet time and shared time'],
      plus: [
        'Один может оживить встречу, другой вовремя заметить, когда нужен перерыв.',
        'One can bring energy to a meeting and the other can spot the need for a break.',
      ],
      risk: [
        'Уединение может выглядеть как охлаждение. Попытка вернуть внимание усиливает желание отойти ещё дальше.',
        'Solitude may look like withdrawal. Trying harder to win attention can increase the need for distance.',
      ],
      first: [
        'Перед паузой обозначьте возвращение. «Побуду один до семи, потом я с тобой».',
        'Name a return time. “I’ll take some quiet time until seven, then I’m with you.”',
      ],
      second: [
        'Попросите конкретное время вместе. «Мне хватит десяти минут после семи».',
        'Ask for a specific time together. “Ten minutes after seven would help.”',
      ],
    },
    {
      axes: ['PAR', 'SZD'],
      theme: 'trust',
      title: ['Когда паузу легко истолковать неверно', 'When a pause invites speculation'],
      plus: [
        'Осторожность помогает заранее согласовать границы общения.',
        'Caution can help set boundaries in advance.',
      ],
      risk: [
        'Молчание оставляет место догадкам. Чем больше уточнений получает тот, кому нужна тишина, тем дальше он может отойти.',
        'Silence leaves space for guesses. Repeated checks can push a person seeking quiet further away.',
      ],
      first: [
        'Назовите факт и проверьте одну версию. «Ответа пока нет. Тебе нужно больше времени?»',
        'State the fact and check one possibility. “I haven’t heard back. Do you need more time?”',
      ],
      second: [
        'Сообщите, когда снова будете доступны. «Я сейчас занят, вернусь завтра утром».',
        'Say when you’ll be available. “I’m busy now and will be back tomorrow morning.”',
      ],
    },
    {
      axes: ['OBC', 'HYI'],
      theme: 'pace',
      title: ['Быстрый старт и тщательная проверка', 'Fast starts and careful checks'],
      plus: [
        'Один замечает пропущенные детали, другой помогает перейти от обсуждения к первой пробе.',
        'One spots missing details while the other gets a first attempt moving.',
      ],
      risk: [
        'Новый рывок до конца проверки может вызвать ещё больше контроля. В ответ хочется обойти согласование.',
        'A new start before review is complete can prompt closer supervision and more temptation to skip review.',
      ],
      first: [
        'Ограничьте проверку одним условием. «Если сумма сходится, можно пробовать».',
        'Limit the check to one condition. “If the total matches, let’s try it.”',
      ],
      second: [
        'Сделайте обратимую пробу и остановитесь для сверки. «Покажу пример до запуска».',
        'Try a reversible step and pause. “I’ll show a sample before we commit.”',
      ],
    },
    {
      axes: ['OBC', 'INA'],
      theme: 'pace',
      title: ['Когда напоминаний становится слишком много', 'When reminders pile up'],
      plus: [
        'Понятный порядок может облегчить возвращение к прерванному делу.',
        'A clear sequence can make it easier to return to interrupted work.',
      ],
      risk: [
        'Много мелких напоминаний дробят внимание. Пропуск очередного шага побуждает напоминать ещё чаще.',
        'Frequent reminders can break focus. A missed step can then prompt even more reminders.',
      ],
      first: [
        'Согласуйте одну сверку и соберите замечания к ней. «Давай посмотрим всё в пятницу».',
        'Agree on one check-in and collect notes for it. “Let’s review everything on Friday.”',
      ],
      second: [
        'Запишите ближайшее действие в одном месте. «Поставлю напоминание и сам пришлю результат».',
        'Write the next action in one place. “I’ll set a reminder and send an update myself.”',
      ],
    },
    {
      axes: ['DEP', 'ANT'],
      theme: 'decision',
      title: ['Когда решение принимает один', 'When one person makes the call'],
      plus: [
        'Готовность начать и способность учитывать чужие пожелания помогают сдвинуть дело.',
        'Initiative and flexibility can get things moving.',
      ],
      risk: [
        'Быструю уступку легко принять за согласие и в следующий раз решить за двоих. Высказать своё желание становится труднее.',
        'A quick concession can look like consent and invite another unilateral choice. Speaking up gets harder.',
      ],
      first: [
        'Назовите своё желание до обсуждения вариантов. «Мне важно закончить к шести».',
        'Name your preference before discussing options. “I’d like to finish by six.”',
      ],
      second: [
        'До действия дождитесь явного ответа. «Предлагаю так. Что ты хочешь изменить?»',
        'Wait for an explicit response. “Here’s my idea. What would you change?”',
      ],
    },
    {
      axes: ['FAI', 'MAC'],
      theme: 'trust',
      title: ['Когда доверие опережает договорённость', 'When trust comes before agreement'],
      plus: [
        'Готовность доверять упрощает старт, умение просчитывать варианты помогает заранее заметить ограничения.',
        'Trust makes it easier to start. Thinking ahead can reveal constraints.',
      ],
      risk: [
        'Один может полагаться на общее обещание, другой держать в уме дополнительные условия. Позднее уточнение легко принять за смену правил.',
        'One may rely on a broad promise while the other assumes extra conditions. Late clarification can feel like changing the rules.',
      ],
      first: [
        'Проговорите своё понимание. «Я рассчитываю на это к пятнице. Всё верно?»',
        'Check your understanding. “I’m counting on this by Friday. Is that right?”',
      ],
      second: [
        'Заранее раскройте условие. «К пятнице успею, если получу ответ сегодня».',
        'Share the condition first. “Friday works if I get a reply today.”',
      ],
    },
    {
      axes: ['KAN', 'ANT'],
      theme: 'decision',
      title: ['Инициатива и право отказаться', 'Initiative and the right to decline'],
      plus: [
        'Один готов действовать, другой может вовремя напомнить, чьё решение требуется.',
        'One can act quickly while the other checks whose decision it is.',
      ],
      risk: [
        'Сделанный за двоих шаг может задеть чувство самостоятельности. Попытка остановить дело может показаться лишним препятствием.',
        'Acting for both can undermine autonomy. A request to stop may feel like an unnecessary obstacle.',
      ],
      first: [
        'Уточните границу. «Подготовить можно сейчас, а подтвердить хочу сам».',
        'Set a boundary. “You can prepare it now. I want to confirm it myself.”',
      ],
      second: [
        'Разделите подготовку и решение. «Я соберу варианты и подожду твоего ответа».',
        'Separate preparation from the decision. “I’ll gather options and wait for your reply.”',
      ],
    },
    {
      axes: ['HUM', 'NAR'],
      theme: 'feedback',
      title: ['Заметить вклад обоих', 'Making both contributions visible'],
      plus: [
        'Внимание к людям и желание видеть результат помогают замечать конкретный вклад.',
        'Consideration and a wish for recognition can make contributions visible.',
      ],
      risk: [
        'Если благодарность идёт только в одну сторону, помощь можно принять за должное. Второй человек может перестать её предлагать.',
        'One-way praise can make support feel taken for granted. The person offering it may stop.',
      ],
      first: [
        'Назовите и свой вклад. «Я подготовил основу. Мне важно, чтобы это тоже прозвучало».',
        'Include your part. “I prepared the groundwork. I’d like that mentioned too.”',
      ],
      second: [
        'Назовите чужой вклад до своего. «Твоя подготовка помогла мне закончить вовремя».',
        'Credit the other person first. “Your preparation helped me finish on time.”',
      ],
    },
    {
      axes: ['HUM', 'DIR'],
      theme: 'feedback',
      title: ['Бережность и ясность', 'Care and clarity'],
      plus: [
        'Один помогает сохранить уважительный тон, второй точно называет, что нужно изменить.',
        'One helps keep a respectful tone while the other names the change needed.',
      ],
      risk: [
        'Смягчённую просьбу можно пропустить. Резкий ответ может побудить другого ещё тщательнее скрывать недовольство.',
        'A softened request may be missed. A sharp reply can make the other person hide concerns even more.',
      ],
      first: [
        'Сформулируйте просьбу прямо. «Мне важно, чтобы ты предупредил заранее».',
        'Make one clear request. “I need some advance notice.”',
      ],
      second: [
        'Отделите наблюдение от оценки. «Здесь расходятся даты. Давай сверим».',
        'Separate observation from judgement. “The dates differ. Let’s check.”',
      ],
    },
    {
      axes: ['NAR', 'NAR'],
      theme: 'feedback',
      title: ['Когда обоим важно признание', 'When both want recognition'],
      plus: [
        'Можно вместе сделать заметным результат, которым вы гордитесь.',
        'You can give visibility to an outcome you are both proud of.',
      ],
      risk: [
        'Каждый может ждать признания первым. Разговор о результате превращается в спор о том, чей вклад важнее.',
        'Each may wait to be acknowledged first. A conversation about results can become a contest over credit.',
      ],
      first: [
        'Назовите один конкретный вклад другого человека, затем свой.',
        'Name one specific contribution by the other person, then your own.',
      ],
      second: [
        '«Ты нашёл идею, я помог довести её до результата».',
        '“You found the idea. I helped bring it to life.”',
      ],
    },
    {
      axes: ['FAI', 'PAR'],
      theme: 'trust',
      title: ['Когда одному достаточно слова', 'When a promise is enough for one'],
      plus: [
        'Доверие помогает начать, осторожность помогает заметить двусмысленность.',
        'Trust helps you begin and caution can catch ambiguity.',
      ],
      risk: [
        'Проверка может прозвучать как обвинение. Чем быстрее один отмахивается от сомнений, тем настойчивее второй просит гарантий.',
        'A check can sound like an accusation. Dismissing doubt may prompt stronger requests for reassurance.',
      ],
      first: [
        'Подтвердите одну важную деталь письменно. «Да, я помню про пятницу».',
        'Confirm a key detail in writing. “Yes, I remember Friday.”',
      ],
      second: [
        'Объясните причину проверки. «Хочу сверить время, чтобы успеть».',
        'Explain the check. “I’m confirming the time so I can make it.”',
      ],
    },
  ]
}
