import type { PersonalityTypeCode as Code } from '../_data/personality-types'
import type { Copy, Theme } from './interaction-scenes'

interface Guide {
  theme: Theme
  title: Copy
  benefit: Copy
  caution: Copy
  action: Copy
  response: Copy
}
export const guides: Partial<Record<Code, Guide>> = {
  AVD: {
    theme: 'contact',
    title: ['Первый шаг после паузы', 'Reaching out after a pause'],
    benefit: ['Время на обдумывание помогает подобрать бережные слова.', 'Time to think can help you find kind words.'],
    caution: [
      'Чем дольше длится пауза, тем труднее может быть заговорить. Другой может принять тишину за потерю интереса.',
      'A longer pause can make it harder to speak. Silence may be mistaken for lost interest.',
    ],
    action: [
      'Отправьте короткое «Мне трудно начать. Я всё ещё хочу поговорить».',
      'Text “It’s hard to start. I still want to talk.”',
    ],
    response: [
      'По договорённости напишите первым. «Можно начать с одного сообщения».',
      'If agreed, reach out first. “We can start with just one text.”',
    ],
  },
  DIR: {
    theme: 'feedback',
    title: ['Насколько прямо говорить', 'How direct to be'],
    benefit: ['Прямая просьба сокращает время на догадки.', 'A direct request takes the guesswork out.'],
    caution: [
      'Прямой ответ может прозвучать резче, чем задумывалось.',
      'A candid answer can sound harsher than intended.',
    ],
    action: [
      'Начните с цели. «Хочу помочь с правкой. Удобно сейчас?»',
      'Start with intent. “I want to help with an edit. Is now good?”',
    ],
    response: [
      'Скажите, в каком виде удобнее получить замечание. «Давай по одному пункту».',
      'Name a format. “One point at a time, please.”',
    ],
  },
  HUM: {
    theme: 'feedback',
    title: ['Как предложить поддержку', 'Offering support'],
    benefit: ['Внимание к переживаниям другого помогает замечать усталость.', 'Care can help you spot fatigue.'],
    caution: [
      'Попытка всё облегчить за другого может лишить его выбора.',
      'Taking over to help can leave little room for choice.',
    ],
    action: [
      'Предложите помощь с правом отказа. «Могу взять один пункт, если хочешь».',
      'Offer help with an opt-out. “I can take one item if you like.”',
    ],
    response: ['Назовите нужный вид помощи. «Мне хватит совета».', 'Specify what helps. “Advice is enough for me.”'],
  },
  KAN: {
    theme: 'decision',
    title: ['Кому принадлежит решение', 'Who decides'],
    benefit: ['Уважение права на выбор помогает договориться на равных.', 'Respect for choice helps both have a say.'],
    caution: [
      'Ожидание явного согласия может выглядеть как нежелание проявить инициативу.',
      'Waiting for explicit agreement may look like reluctance to initiate.',
    ],
    action: [
      'Озвучьте предпочтение. «Я за первый вариант. Ты как?»',
      'State a preference. “I favour the first option. What about you?”',
    ],
    response: [
      'Обозначьте границы поручения. «Выбирай время, место согласуем вместе».',
      'Set the scope. “Choose the time. We’ll agree on the place together.”',
    ],
  },
  FAI: {
    theme: 'trust',
    title: ['Доверие к обещанию', 'Trust in promises'],
    benefit: ['Доверие позволяет начать без долгих проверок.', 'Trust helps you start without lengthy checks.'],
    caution: [
      'Устное обещание можно понять по-разному и обнаружить это только в конце.',
      'Different readings of a promise may only surface at the end.',
    ],
    action: [
      'Повторите договорённость своими словами. «Значит, встречаемся до обеда?»',
      'Restate the agreement. “So we’re meeting before lunch?”',
    ],
    response: [
      'Назовите одну деталь, которую стоит зафиксировать. «Запишем время».',
      'Choose one detail to record. “Let’s note the time.”',
    ],
  },
  MAC: {
    theme: 'trust',
    title: ['Что стоит за предложением', 'Interests behind a proposal'],
    benefit: ['Планирование наперёд помогает предусмотреть запасной вариант.', 'Thinking ahead can reveal a fallback.'],
    caution: [
      'Если мотивы остаются за кадром, другой человек может почувствовать давление.',
      'Unspoken motives can leave the other person feeling pressured.',
    ],
    action: [
      'Назовите свою выгоду. «Так я сэкономлю время. Что важно тебе?»',
      'State your interest. “That saves me time. What matters to you?”',
    ],
    response: [
      'Перед согласием уточните условие. «А если сроки изменятся?»',
      'Check a condition. “What if the deadline changes?”',
    ],
  },
  NAR: {
    theme: 'feedback',
    title: ['Признание вклада', 'Recognising contributions'],
    benefit: [
      'Желание видеть результат помогает отмечать достижения.',
      'A wish for recognition can bring achievements into focus.',
    ],
    caution: [
      'Если вклад остался незамеченным, деловое замечание может прозвучать как обесценивание.',
      'Feedback may feel dismissive if effort went unnoticed.',
    ],
    action: [
      'Скажите, какую часть вы сделали. «Я подготовил расчёт, давай его отметим».',
      'Name your part. “I did the numbers. Let’s credit that.”',
    ],
    response: [
      'Отметьте конкретный вклад до замечания. «Твой расчёт сэкономил нам день».',
      'Give credit before feedback. “Your numbers saved us a day.”',
    ],
  },
  ANT: {
    theme: 'decision',
    title: ['Скорость решения и риск', 'Decision speed and risk'],
    benefit: [
      'Готовность рискнуть помогает сдвинуть застрявшее дело.',
      'Readiness to take a risk can get things moving.',
    ],
    caution: [
      'Решение может опередить согласие того, кто разделит последствия.',
      'Action may precede agreement from the person sharing the consequences.',
    ],
    action: [
      'Отведите время на возражения. «Начну после твоего подтверждения».',
      'Allow objections. “I’ll start after you confirm.”',
    ],
    response: [
      'Назовите предел риска. «Готов попробовать на один день».',
      'Set a risk limit. “I can try it for a day.”',
    ],
  },
  SZD: {
    theme: 'space',
    title: ['Время наедине', 'Time alone'],
    benefit: ['Пауза помогает восстановить внимание.', 'A pause can restore focus.'],
    caution: ['Уход в свои дела легко принять за потерю интереса.', 'Taking space can look like lost interest.'],
    action: [
      'Обозначьте время возвращения. «После обеда я снова на связи».',
      'Name your return. “I’ll be available after lunch.”',
    ],
    response: ['Согласуйте момент контакта. «Давай спишемся в три».', 'Set a check-in. “Let’s text at three.”'],
  },
  OBC: {
    theme: 'pace',
    title: ['Когда уже достаточно хорошо', 'When good is good enough'],
    benefit: ['Тщательность помогает заметить недочёты до завершения.', 'Careful review catches problems early.'],
    caution: [
      'Бесконечные уточнения могут задержать результат и ощущаться как недоверие.',
      'Endless revisions may delay delivery and feel like distrust.',
    ],
    action: [
      'Назовите один обязательный критерий. «Главное, чтобы сошлась сумма».',
      'Pick one essential check. “The total must match.”',
    ],
    response: [
      'Предложите границу правок. «После этой сверки заканчиваем?»',
      'Suggest a stopping point. “Can we finish after this check?”',
    ],
  },
  PAR: {
    theme: 'trust',
    title: ['Проверки и ясность', 'Checks and clarity'],
    benefit: ['Осторожность помогает обнаружить слабое место плана.', 'Caution can expose a weak point in a plan.'],
    caution: ['Повторный вопрос может показаться обвинением.', 'Repeated questions may feel accusatory.'],
    action: ['Объясните цель проверки. «Хочу убедиться, что успею».', 'Explain why you check. “I want to be on time.”'],
    response: [
      'Дайте проверяемый ориентир. «Подтверждение в календаре».',
      'Give a reference. “It’s confirmed in the calendar.”',
    ],
  },
  HIS: {
    theme: 'contact',
    title: ['Потребность в отклике', 'Looking for a response'],
    benefit: ['Выразительная реакция помогает оживить разговор.', 'Visible enthusiasm can enliven conversation.'],
    caution: ['Тихий ответ легко принять за равнодушие.', 'A quiet reply can look like indifference.'],
    action: [
      'Скажите, какой отклик нужен. «Мне важно услышать твоё мнение».',
      'State what would help. “I’d like your take.”',
    ],
    response: [
      'Коротко назовите, что зацепило. «Мне запомнилось начало».',
      'Name what stood out. “I remember the opening.”',
    ],
  },
  DEP: {
    theme: 'decision',
    title: ['Как услышать оба желания', 'Hearing both preferences'],
    benefit: ['Гибкость упрощает поиск удобного варианта.', 'Flexibility helps find a workable option.'],
    caution: [
      'За быстрым согласием может потеряться собственное желание.',
      'A quick yes can hide a personal preference.',
    ],
    action: ['Сначала назовите свой вариант. «Я бы выбрал завтра».', 'Name your pick first. “I’d prefer tomorrow.”'],
    response: [
      'Предложите записать варианты независимо и затем сравнить.',
      'Suggest writing down options independently before comparing.',
    ],
  },
  BOR: {
    theme: 'contact',
    title: ['Сильная реакция на перемены', 'Strong reactions to change'],
    benefit: ['Чуткость помогает заметить напряжение в разговоре.', 'Sensitivity helps notice tension.'],
    caution: [
      'За сильной реакцией можно упустить исходную просьбу.',
      'A strong reaction can obscure the original request.',
    ],
    action: [
      'Возьмите паузу и сформулируйте одну просьбу. «Предупреди меня в следующий раз».',
      'Pause and make one request. “Give me a heads-up next time.”',
    ],
    response: [
      'Сверьте услышанное. «Тебе важно узнать заранее?»',
      'Check your understanding. “You want advance notice?”',
    ],
  },
  SZT: {
    theme: 'decision',
    title: ['Необычный взгляд', 'Unusual perspectives'],
    benefit: ['Неожиданная идея помогает увидеть запасной путь.', 'An unusual idea can reveal another route.'],
    caution: [
      'Переход от идеи к действию может быть непонятен собеседнику.',
      'How an idea translates into action may be unclear.',
    ],
    action: ['Приведите один пример. «Покажу на первом шаге».', 'Use one example. “I’ll show you the first step.”'],
    response: [
      'Предложите короткую пробу. «Давай проверим на одном случае».',
      'Suggest a trial. “Let’s test one case.”',
    ],
  },
  ALX: {
    theme: 'contact',
    title: ['Как назвать переживание', 'Finding words for feelings'],
    benefit: [
      'Начать с наблюдаемого факта можно ещё до того, как найдутся слова о чувствах.',
      'A fact can start the conversation before words for feelings come.',
    ],
    caution: [
      'Короткий ответ может прозвучать холодно, даже когда тема важна.',
      'A short answer can sound cold even when the topic matters.',
    ],
    action: [
      'Опишите факт. «Пока не знаю, что чувствую. Я всё ещё думаю об этом».',
      'Describe a fact. “I’m still thinking about it. I can’t name the feeling yet.”',
    ],
    response: [
      'Дайте время на ответ. «Можем начать с того, что произошло».',
      'Give time. “We can start with what happened.”',
    ],
  },
  INA: {
    theme: 'pace',
    title: ['Возвращение к делу', 'Getting back on track'],
    benefit: [
      'Записанный следующий шаг облегчает возвращение после перерыва.',
      'A written next step can help after interruptions.',
    ],
    caution: ['При переключении дел устная просьба может потеряться.', 'Spoken requests can get lost during a switch.'],
    action: ['Оставьте себе одну заметку. «Продолжу с последней строки».', 'Leave a note. “Resume at the last line.”'],
    response: ['Соберите просьбу в одно сообщение с датой.', 'Put the request and date in one message.'],
  },
  HYI: {
    theme: 'pace',
    title: ['Темп и очередность', 'Pace and turn taking'],
    benefit: ['Быстрая реакция помогает перейти к пробе.', 'Quick reactions can start a trial.'],
    caution: [
      'Разный темп может оставить одну из идей недосказанной.',
      'A difference in pace can leave ideas unfinished.',
    ],
    action: [
      'Запишите следующую мысль и дайте собеседнику закончить.',
      'Note the thought and let the other person finish.',
    ],
    response: [
      'Обозначьте очередь. «Ещё одна фраза, и я передам слово».',
      'Mark a turn. “One more sentence and over to you.”',
    ],
  },
  ASD: {
    theme: 'space',
    title: ['Ясность и комфорт общения', 'Clarity and comfort'],
    benefit: ['Явная договорённость уменьшает число догадок.', 'Explicit agreements reduce guesswork.'],
    caution: [
      'В шумной обстановке намёк или смена плана могут остаться незамеченными.',
      'A hint or change of plan may be missed in a noisy setting.',
    ],
    action: [
      'Назовите удобные условия. «Давай отойдём в тихое место».',
      'Name a preference. “Let’s move somewhere quieter.”',
    ],
    response: ['Сообщите об изменении прямо и заранее.', 'Give clear advance notice of changes.'],
  },
  PAG: {
    theme: 'feedback',
    title: ['Когда трудно возразить', 'Voicing disagreement'],
    benefit: [
      'Время подумать помогает сформулировать вежливое возражение.',
      'Time to think can help frame a polite objection.',
    ],
    caution: ['Отложенное возражение легко принять за согласие.', 'An unspoken objection may look like agreement.'],
    action: [
      'Скажите, с чем не согласны. «Этот срок мне не подходит».',
      'Name the sticking point. “That deadline won’t work for me.”',
    ],
    response: ['Оставьте возможность отказа. «Если неудобно, перенесём».', 'Allow a refusal. “We can reschedule.”'],
  },
  HON: {
    theme: 'trust',
    title: ['Справедливое распределение', 'Sharing fairly'],
    benefit: ['Ясные правила помогают распределить общий ресурс.', 'Clear rules can help divide a shared resource.'],
    caution: [
      'Равные доли и учёт усилий могут означать разные представления о справедливости.',
      'Equal shares and rewarding effort can reflect different ideas of fairness.',
    ],
    action: ['Назовите принцип. «Предлагаю разделить поровну».', 'Name a principle. “I suggest equal shares.”'],
    response: ['Покажите, как правило скажется на каждом.', 'Show what the rule would mean for each of you.'],
  },
  SAD: {
    theme: 'feedback',
    title: ['Границы шуток и соперничества', 'Limits of banter and rivalry'],
    benefit: [
      'Заранее согласованные правила помогают сохранить азарт игры.',
      'Agreed rules can keep competition playful.',
    ],
    caution: [
      'Поддразнивание может задеть, даже если собеседник улыбается.',
      'Teasing can hurt even when the other person smiles.',
    ],
    action: ['Если услышали «стоп», сразу смените тему.', 'On hearing “stop”, switch topics straight away.'],
    response: [
      'Обозначьте границу. «Про это шутить не хочу».',
      'Set a boundary. “That topic is off limits for jokes.”',
    ],
  },
}
