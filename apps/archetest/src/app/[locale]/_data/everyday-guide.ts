import type { PersonalityTypeCode } from './personality-types'

type Contexts = readonly [stress: string, relationships: string, work: string, balance: string, conversation: string]
const articles: Partial<Record<PersonalityTypeCode, Record<'ru' | 'en', Contexts>>> = {
  PAR: {
    ru: [
      'После напряжённого дня даже точка в конце сообщения может показаться намёком на недовольство.',
      'Если близкий меняет планы, хочется понять причину. Несколько вопросов подряд могут прозвучать как допрос.',
      'Перед сделкой вы замечаете, что устные обещания расходятся с договором. Хороший повод письменно уточнить условия.',
      'Разделите лист на две части. Слева запишите, что точно произошло, справа — что вы об этом подумали.',
      'Объясните причину перемены и скажите, что остаётся в силе. «Я задержусь на полчаса. За билетами по-прежнему заеду сам».',
    ],
    en: [
      'After a tense day, even a full stop in a message can feel like a sign of irritation.',
      'When someone changes plans you want to know why. Several questions in a row can feel like an interrogation.',
      'You catch a mismatch between a verbal promise and a contract. This is a good time to clarify the terms in writing.',
      'Divide a sheet of paper in two. Write down what happened on the left and what you thought about it on the right.',
      'Explain what changed and what still stands. “I’ll be half an hour late. I’m still picking up the tickets.”',
    ],
  },
  SZD: {
    ru: [
      'Когда разговоров слишком много, может захотеться отключить телефон и принимать решения в одиночку.',
      'Вечер в одной комнате за разными занятиями тоже может ощущаться как близость. Полезно обсудить, как каждый понимает внимание.',
      'Самостоятельно разобраться в задаче бывает проще, чем думать вслух на совещании. Команде поможет короткое сообщение о ходе работы.',
      'Перед тем как уединиться, договоритесь, когда снова будете на связи.',
      'Дайте время обдумать вопрос. «Я пришлю варианты письмом. Давай обсудим их завтра после обеда?»',
    ],
    en: [
      'After too many conversations you may want to switch off your phone and make decisions alone.',
      'An evening doing separate things in the same room can feel intimate. Talk about what attention means to each of you.',
      'You may find it easier to work through a task alone than to think aloud in a meeting. A short update helps the team follow along.',
      'Before taking time alone, agree on when you will be available again.',
      'Allow time for thought. “I’ll send the options by email. Could we talk tomorrow after lunch?”',
    ],
  },
  SZT: {
    ru: [
      'В неопределённости совпадения могут казаться особенно значимыми. Порой за поиском связей теряется исходный вопрос.',
      'Ассоциация с книгой или песней помогает поделиться переживанием, если объяснить, какой именно момент вы имеете в виду.',
      'Вы замечаете сходство задач из разных областей. Покажите коллегам на одном примере, как перенести решение из одной области в другую.',
      'Спросите себя, что ещё объясняет совпадение и какой факт помог бы выбрать между версиями.',
      'Проявите интерес к ходу мысли. «Как ты связал эти события? Давай посмотрим, что мы знаем о каждом».',
    ],
    en: [
      'Coincidences can feel especially meaningful in uncertain times. The original question can get lost in the search for connections.',
      'A book or a song can help convey a feeling if you explain which moment you have in mind.',
      'You spot similarities across fields. Walk colleagues through one example of how a solution might transfer.',
      'Ask what else could explain the coincidence and what evidence would help you choose between explanations.',
      'Show interest in the reasoning. “How did you connect those events? Let’s look at what we know about each.”',
    ],
  },
  ANT: {
    ru: [
      'Когда срок поджимает, согласование может казаться пустой формальностью, даже если оно защищает чьи-то интересы.',
      'Готовность пересмотреть привычный порядок помогает договариваться о быте, если у обоих остаётся право отказаться.',
      'Вы можете первым заметить бессмысленный отчёт. Узнайте, кто пользуется его данными, прежде чем убирать его из процесса.',
      'Перед тем как обойти правило, проверьте, кто несёт риск и как вернуть всё обратно.',
      'Объясните цель ограничения и назовите, где возможен выбор. «Сумму мы согласуем вместе, а способ закупки можешь выбрать сам».',
    ],
    en: [
      'With a deadline approaching, approval may feel like a formality even when it protects someone’s interests.',
      'Questioning routines can help renegotiate chores when both people can decline a proposal.',
      'You may be the first to spot a redundant report. Find out who uses the data before you drop it.',
      'Before working around a rule, check who bears the risk and how to undo the change.',
      'Explain the purpose of a limit and where there is room to choose. “Let’s agree on the budget together. You can decide how to buy the supplies.”',
    ],
  },
  BOR: {
    ru: [
      'После обидного замечания может хотеться ответить немедленно. Через час та же фраза порой звучит иначе.',
      'Вы быстро замечаете перемену настроения близкого. Уточнение помогает отделить его переживания от своих опасений.',
      'Вы можете заметить, что команда напряжена, пока все ещё обсуждают сроки. Предложите короткую паузу и спросите, что осталось непонятным.',
      'Назовите чувство и потребность отдельно. «Я расстроен. Мне важно понять, о чём мы договорились».',
      'Сначала признайте, что разговор важен. «Я вижу, что тебя это задело. Хочешь, я послушаю?»',
    ],
    en: [
      'After a hurtful remark you may want to answer immediately. An hour later the same words can sound different.',
      'You notice a loved one’s mood shift quickly. A question can help separate their experience from your fears.',
      'You may sense tension while the team is still discussing deadlines. Suggest a brief pause and ask what remains unclear.',
      'Name your feeling and your need separately. “I’m upset. I need to understand what we agreed on.”',
      'Acknowledge that the conversation matters. “I can see that hurt. Would you like me to listen?”',
    ],
  },
  HIS: {
    ru: [
      'Когда никто не откликается, может захотеться говорить ярче и дольше, хотя собеседникам нужно время на ответ.',
      'Подробный рассказ о своём дне оживляет ужин. Иногда достаточно сделать паузу, чтобы услышать историю другого.',
      'Вы помогаете аудитории запомнить главное через историю. После выступления полезно проверить, какое решение люди унесли с собой.',
      'Закончив рассказ, задайте один открытый вопрос и дайте собеседнику время подумать.',
      'Покажите, что услышали главное. «Мне запомнилось, как ты решился на этот шаг. Что было потом?»',
    ],
    en: [
      'When nobody reacts you may want to speak more vividly and at greater length, even as listeners need time to respond.',
      'A lively story about your day can brighten dinner. A pause gives the other person a chance to share theirs.',
      'Stories help your audience remember the point. Afterwards, check what decision they took away.',
      'After telling your story, ask one open question and give the listener time to think.',
      'Show what you heard. “I remember how you decided to take that step. What happened next?”',
    ],
  },
  NAR: {
    ru: [
      'Если проект критикуют при всех, бывает трудно расслышать полезное предложение за резким тоном.',
      'Вы можете заразить близких энтузиазмом. Спросите, чего они сами ждут от общих планов, прежде чем брать организацию на себя.',
      'Уверенность помогает взять ответственность за трудный проект. Важно оставить место возражениям тех, кто видит риски.',
      'Попросите назвать одно достоинство и одно слабое место идеи. Выслушайте оба ответа до конца.',
      'Говорите о конкретном решении и его последствиях. «Твой план сократил срок. Давай ещё проверим нагрузку на команду».',
    ],
    en: [
      'Public criticism of a project can make it hard to hear a helpful suggestion behind a sharp tone.',
      'Your enthusiasm may be infectious. Ask what others want from shared plans before taking charge.',
      'Confidence helps you take responsibility for a demanding project. Make room for objections from people who see risks.',
      'Ask for one strength and one weakness of the idea. Listen to both answers in full.',
      'Talk about a specific choice and its effects. “Your plan cut delivery time. Let’s check the team’s workload too.”',
    ],
  },
  AVD: {
    ru: [
      'В ожидании оценки даже короткое письмо можно многократно переписывать или оставлять в черновиках.',
      'Иногда хочется отказаться от встречи раньше, чем кто-то успеет отказать вам. Можно начать с приглашения на короткую прогулку.',
      'Вы внимательно готовитесь к обсуждению. Если трудно выступить без подготовки, пришлите один вопрос до встречи.',
      'Выберите маленькое действие, которое готовы сделать даже с волнением. Например, задать один вопрос в чате.',
      'Спросите, в каком формате удобнее ответить. «Можно сказать сейчас или написать мне позже».',
    ],
    en: [
      'When you expect judgement, even a short email may go through many drafts or never get sent.',
      'You may decline a meeting before someone else can turn you down. Try inviting them on a short walk.',
      'You prepare carefully for discussions. If speaking on the spot feels difficult, send a question ahead of time.',
      'Choose a small action you are willing to take while nervous, such as asking one question in a chat.',
      'Ask which response format feels easiest. “You can tell me now or write to me later.”',
    ],
  },
  DEP: {
    ru: [
      'При нескольких противоречивых советах бывает сложно услышать собственное предпочтение.',
      'Совместные решения дают чувство опоры. Если всегда подстраиваться, близкий может и не узнать, чего вам хочется.',
      'Вы вовремя обращаетесь за помощью. Чтобы не ждать одобрения на каждом этапе, уточните границы своих полномочий.',
      'Прежде чем спросить совета, запишите свой первый выбор и одну причину в его пользу.',
      'Предложите помощь, оставив человеку выбор. «Я могу обсудить с тобой варианты. Какой тебе самому ближе?»',
    ],
    en: [
      'Conflicting advice can make it hard to hear your own preference.',
      'Shared decisions can feel reassuring. If you always adapt, someone close to you may never learn what you want.',
      'You know when to ask for help. Clarify which decisions you can make on your own to avoid waiting for approval at every step.',
      'Before asking for advice, write down your first choice and one reason for it.',
      'Offer help while leaving the choice open. “I can talk through the options with you. Which one appeals to you?”',
    ],
  },
  OBC: {
    ru: [
      'Перед сдачей работы хочется довести до идеала даже детали, которые уже ни на что не влияют.',
      'Забота о порядке помогает вести общие дела. Но если у каждого своя мера порядка, напоминание легко принять за упрёк.',
      'В таблице вы находите расхождение в одной строке. Заранее решите, какие ошибки важны до отправки, а что можно поправить позже.',
      'Определите два критерия готовности. Когда они выполнены, остановитесь и передайте работу дальше.',
      'Согласуйте понятный результат и срок. «Сегодня нужны верные суммы. Оформление сможем обсудить завтра».',
    ],
    en: [
      'Just before delivery, you may want to perfect details that no longer affect the outcome.',
      'Keeping things in order helps a household run smoothly. Different standards can make a reminder sound like criticism.',
      'You catch a discrepancy in a single row of a spreadsheet. Decide which issues must be fixed before sending it and which can wait.',
      'Define two criteria for completion. When both are met, stop and hand the work over.',
      'Agree on an outcome and a deadline. “Today we need accurate totals. We can discuss formatting tomorrow.”',
    ],
  },
}

export function getEverydayGuide(code: PersonalityTypeCode, locale: string) {
  return articles[code]?.[locale === 'ru' ? 'ru' : 'en']
}
