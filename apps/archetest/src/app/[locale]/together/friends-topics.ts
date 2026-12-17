import type { Scenario } from './topics'

export const friendsTopics: Scenario[] = [
  {
    traits: [
      'HIS',
      'DEP',
    ],
    discuss: false,
    thanksForResponse: true,
    ru: {
      title: 'После долгой паузы',
      question: 'Как вам проще снова начать общаться после долгого перерыва?',
      answers: [
        'Получить смешную картинку',
        'Услышать «Скучаю»',
        'Сразу договориться о встрече',
      ],
      thanks: [
        'помогаешь мне снова начать разговор с мелочи',
        'говоришь, что скучаешь',
        'предлагаешь конкретный день',
      ],
      insight:
        'Чем дольше молчим, тем больше кажется, что для первого сообщения нужен повод. Иногда достаточно одной знакомой шутки.',
      ask: 'С какого сообщения тебе проще всего начать разговор после паузы?',
      plan:
        'На этой неделе отправим друг другу по одной вещи, которая напомнила о нашей дружбе. Отвечать сразу необязательно.',
    },
    en: {
      title: 'After a long break',
      question: 'How would you like to reconnect after a long silence?',
      answers: [
        'Get a funny picture',
        'Hear “I miss you”',
        'Pick a day to meet',
      ],
      thanks: [
        'making it easy to start small',
        'telling me you miss me',
        'suggesting a day to meet',
      ],
      insight:
        'The longer the silence, the harder it can feel to find a reason to write. A familiar joke can be enough.',
      ask: 'What kind of message makes it easy to get back in touch?',
      plan: 'This week we’ll each send one thing that reminded us of our friendship. No rush to reply.',
    },
  },
  {
    traits: [
      'AVD',
      'PAR',
    ],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Ответ в чате',
      question: 'Друг прочитал сообщение и занят. Чего вам хватит?',
      answers: [
        'Реакции на сообщение',
        'Пары слов о том, когда ждать ответа',
        'Ответа позже, без объяснений',
      ],
      thanks: [
        'даёшь знать, что сообщение дошло',
        'помогаешь понять, когда ждать ответа',
        'оставляешь время на ответ',
      ],
      insight: 'Метка «прочитано» ничего не говорит о том, есть ли сейчас силы на разговор.',
      ask: 'Как я пойму, что на этот раз ответ нужен срочно?',
      plan:
        'Если ответ нужен сегодня, напишем об этом прямо. В остальных случаях разрешим себе отвечать в удобное время.',
    },
    en: {
      title: 'Messages',
      question: 'A friend has read your message but is busy. What works for you?',
      answers: [
        'A reaction to the message',
        'A rough idea of when to expect a reply',
        'A later reply without an explanation',
      ],
      thanks: [
        'letting me know my message reached you',
        'telling me when to expect a reply',
        'giving me time to reply',
      ],
      insight: 'A read receipt says little about whether someone has the energy for a conversation.',
      ask: 'How will I know when a reply is urgent?',
      plan: 'If we need a reply today, we’ll say so. Otherwise we’ll reply when we can.',
    },
  },
  {
    traits: [
      'OBC',
      'SZT',
    ],
    discuss: false,
    ru: {
      title: 'Инициатива',
      question: 'Как вам приятнее договариваться о встречах?',
      answers: [
        'Предлагать идеи по очереди',
        'Назначить постоянный день',
        'Звать друг друга, когда есть настроение',
      ],
      thanks: [
        'делишь со мной заботу о встречах',
        'находишь для нас время в календаре',
        'зовёшь меня без особого повода',
      ],
      insight:
        'Тот, кто часто зовёт первым, может сомневаться во взаимности. Тот, кто охотно соглашается, может считать свой интерес очевидным.',
      ask: 'Когда тебе особенно приятно получить приглашение от меня?',
      plan: 'Один предложит, чем заняться, другой выберет время. В следующий раз поменяемся.',
    },
    en: {
      title: 'Making plans',
      question: 'How do you like to make plans with a friend?',
      answers: [
        'Take turns suggesting ideas',
        'Have a regular day',
        'Invite each other when the mood strikes',
      ],
      thanks: [
        'sharing the effort of making plans',
        'keeping time for us on your calendar',
        'inviting me for no special reason',
      ],
      insight:
        'The person who usually initiates might wonder if the interest is mutual. The one who happily accepts may think it’s obvious.',
      ask: 'When would an invitation from me mean the most?',
      plan: 'One of us will suggest an activity and the other will choose a time. Next time we’ll swap.',
    },
  },
  {
    traits: [
      'SZD',
      'HIS',
    ],
    discuss: false,
    ru: {
      title: 'Компания',
      question: 'Какой встречи вам сейчас больше хочется?',
      answers: [
        'Поговорить с глазу на глаз',
        'Собрать знакомых',
        'Вместе заняться любимым делом',
      ],
      thanks: [
        'находишь время поговорить наедине',
        'знакомишь меня с интересными людьми',
        'делишься тем, что тебе нравится',
      ],
      insight: 'В большой компании можно прекрасно провести время и так и не узнать, как дела друг у друга.',
      ask: 'Что мы давно хотели обсудить без посторонних?',
      plan: 'Перед следующей встречей уточним, кого зовём. Оставим хотя бы четверть часа, чтобы поговорить вдвоём.',
    },
    en: {
      title: 'Company',
      question: 'What kind of get-together would you enjoy right now?',
      answers: [
        'A one-on-one conversation',
        'A group of friends',
        'A shared hobby',
      ],
      thanks: [
        'making time for a private chat',
        'introducing me to interesting people',
        'sharing what you love',
      ],
      insight: 'A great group outing can end without either of you finding out how the other is doing.',
      ask: 'What have we been meaning to talk about in private?',
      plan: 'We’ll check who is coming before we invite anyone else and keep fifteen minutes to catch up one on one.',
    },
  },
  {
    traits: [
      'BOR',
      'DEP',
    ],
    discuss: true,
    ru: {
      title: 'Когда трудно',
      question: 'Друг узнаёт, что у вас выдалась тяжёлая неделя. Что пригодится?',
      answers: [
        'Разговор без советов',
        'Помощь с конкретным делом',
        'Возможность отвлечься вместе',
      ],
      thanks: [
        'доверяешь мне свои переживания',
        'подсказываешь, чем я могу помочь',
        'показываешь, когда лучше переключиться',
      ],
      insight: 'Сменить тему иногда означает дать передышку. А иногда человеку как раз хотелось выговориться.',
      ask: 'Как мне понять, что сейчас хочется поговорить о другом?',
      plan: 'Прежде чем советовать, спросим, что сейчас нужнее — разговор, помощь или прогулка.',
    },
    en: {
      title: 'A rough week',
      question: 'A friend hears you’ve had a rough week. What would help?',
      answers: [
        'A conversation without advice',
        'Help with one task',
        'A distraction together',
      ],
      thanks: [
        'trusting me with your worries',
        'letting me know what would help',
        'showing me when a change of scene helps',
      ],
      insight: 'Changing the subject can be a relief or cut short a story someone needed to tell.',
      ask: 'How can I tell when you’d like to talk about something else?',
      plan: 'Before offering advice we’ll ask whether a chat, practical help or a walk would feel best.',
    },
  },
  {
    traits: [
      'AVD',
      'BOR',
    ],
    discuss: true,
    ru: {
      title: 'Задевшая шутка',
      question: 'Как вам проще сказать, что шутка задела?',
      answers: [
        'Сразу коротко остановить',
        'Написать позже лично',
        'Поговорить наедине при встрече',
      ],
      thanks: [
        'сразу обозначаешь границу',
        'пишешь о сложном напрямую',
        'находишь время для личного разговора',
      ],
      insight: 'Смех в компании иногда помогает скрыть неловкость. Спокойный сигнал позволяет вовремя остановиться.',
      ask: 'Какой фразы хватит, чтобы сменить тему?',
      plan:
        'Договоримся, что слов «давай без этого» достаточно. Остановимся сразу, а обсуждать будем наедине, если оба захотим.',
    },
    en: {
      title: 'A joke that hurt',
      question: 'How would you prefer to say that a joke hurt?',
      answers: [
        'Stop it briefly on the spot',
        'Send a private message later',
        'Talk privately in person',
      ],
      thanks: [
        'drawing a clear line right away',
        'writing directly about something difficult',
        'making time to talk in private',
      ],
      insight: 'Laughing along can hide discomfort. A simple signal makes it easier to stop in time.',
      ask: 'What words would be enough to change the subject?',
      plan: 'We’ll take “let’s leave that one” as a cue to stop. We can talk privately later if we both want to.',
    },
  },
  {
    traits: [
      'PAR',
      'AVD',
    ],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Личные истории',
      question: 'Вы рассказали что-то личное. Как обозначить, что можно пересказывать?',
      answers: [
        'По умолчанию всё остаётся между нами',
        'Отдельно отметить личную часть',
        'Спросить перед каждым пересказом',
      ],
      thanks: [
        'бережёшь доверие',
        'помогаешь понять, что оставить между нами',
        'спрашиваешь разрешения',
      ],
      insight: 'Даже без имени знакомые могут узнать человека по деталям истории.',
      ask: 'Что мне лучше никогда не пересказывать без твоего согласия?',
      plan: 'До явного разрешения оставим личные истории и скриншоты переписки между нами.',
    },
    en: {
      title: 'Private stories',
      question: 'How would you like to set limits on sharing a personal story?',
      answers: [
        'Keep everything private by default',
        'Point out the private part',
        'Ask before retelling it each time',
      ],
      thanks: [
        'protecting our trust',
        'clarifying what stays between us',
        'asking first',
      ],
      insight: 'Mutual friends may recognise someone from details even when no names are used.',
      ask: 'What would you like me to always check before sharing?',
      plan: 'We’ll keep personal stories and screenshots between us unless we have explicit permission.',
    },
  },
  {
    traits: [
      'OBC',
      'ANT',
    ],
    discuss: true,
    ru: {
      title: 'Стоимость планов',
      question: 'Как выбрать место, если у нас разный бюджет?',
      answers: [
        'Заранее назвать комфортную сумму',
        'Начать с бесплатного варианта',
        'Предложить несколько мест на выбор',
      ],
      thanks: [
        'помогаешь планировать расходы',
        'помнишь, что можно увидеться бесплатно',
        'оставляешь выбор',
      ],
      insight: 'Отказ от дорогой встречи легко принять за нежелание видеться.',
      ask: 'Какая встреча порадовала бы нас обоих без лишних трат?',
      plan: 'Для следующей встречи предложим и бесплатный вариант. Объяснять свой бюджет не придётся.',
    },
    en: {
      title: 'Cost of plans',
      question: 'How should we pick a place on different budgets?',
      answers: [
        'Agree on a comfortable limit',
        'Start with a free option',
        'Offer several places to choose from',
      ],
      thanks: [
        'helping me plan my spending',
        'remembering we can meet for free',
        'leaving room to choose',
      ],
      insight: 'Declining an expensive outing can look like not wanting to meet.',
      ask: 'What would we both enjoy without spending much?',
      plan: 'We’ll include a free option in our next invitation. Neither of us needs to explain our budget.',
    },
  },
  {
    traits: [
      'DEP',
      'OBC',
    ],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Отмена встречи',
      question: 'Что особенно важно, если друг отменяет планы?',
      answers: [
        'Узнать как можно раньше',
        'Получить новую дату',
        'Услышать, что встреча всё ещё важна',
      ],
      thanks: [
        'предупреждаешь о переменах',
        'помогаешь найти другое время',
        'напоминаешь, что хочешь увидеться',
      ],
      insight: 'Новая дата помогает сохранить планы, а несколько тёплых слов могут снять сомнения в самой дружбе.',
      ask: 'Что тебе труднее всего при отмене планов?',
      plan: 'Если планы сорвутся, сразу предупредим и скажем, когда сможем вернуться к выбору даты.',
    },
    en: {
      title: 'Cancelled plans',
      question: 'What matters most if a friend cancels?',
      answers: [
        'Finding out early',
        'Getting a new date',
        'Hearing that meeting still matters',
      ],
      thanks: [
        'letting me know plans have changed',
        'finding another time',
        'reminding me you still want to meet',
      ],
      insight: 'A new date keeps plans alive. A few warm words may ease doubts about the friendship itself.',
      ask: 'What’s hardest for you when plans fall through?',
      plan: 'If plans change we’ll say so promptly and let each other know when we can reschedule.',
    },
  },
  {
    traits: [
      'HIS',
      'NAR',
    ],
    discuss: false,
    ru: {
      title: 'Хорошие новости',
      question: 'Как вам нравится делиться успехом?',
      answers: [
        'Рассказать всю историю',
        'Отметить вместе',
        'Поделиться короткой новостью лично',
      ],
      thanks: [
        'рассказываешь, что стояло за успехом',
        'зовёшь меня разделить радость',
        'сообщаешь важное лично',
      ],
      insight:
        'Радость за друга может выражаться в расспросах или в предложении отпраздновать. Кому-то достаточно тихого поздравления.',
      ask: 'Как мне лучше откликнуться на твою следующую победу?',
      plan: 'Поделимся по одной маленькой победе недели и спросим, хочется ли рассказать о ней подробнее.',
    },
    en: {
      title: 'Good news',
      question: 'How do you like to share a success?',
      answers: [
        'Tell the whole story',
        'Celebrate together',
        'Send a short private message',
      ],
      thanks: [
        'sharing the story behind the achievement',
        'inviting me to celebrate',
        'telling me personally',
      ],
      insight: 'Curious questions or a celebration can show delight. Sometimes a quiet congratulations is enough.',
      ask: 'What response would make your next win feel special?',
      plan: 'We’ll each share a small win this week and ask if the other wants to tell the story.',
    },
  },
  {
    traits: [
      'DEP',
      'SZT',
    ],
    discuss: false,
    ru: {
      title: 'Поддержать друга',
      question: 'Что вы обычно предлагаете другу после тяжёлой недели?',
      answers: [
        'Выслушать без советов',
        'Взять на себя одно дело',
        'Вместе отвлечься',
      ],
      thanks: [
        'даёшь мне выговориться',
        'снимаешь с меня часть нагрузки',
        'помогаешь переключиться',
      ],
      insight: 'Самый привычный способ помочь может отличаться от того, чего друг ждёт сегодня.',
      ask: 'Какая моя помощь запомнилась тебе больше всего?',
      plan: 'Предложим один конкретный способ помочь и дадим возможность выбрать другой.',
    },
    en: {
      title: 'Supporting a friend',
      question: 'What do you usually offer a friend after a hard week?',
      answers: [
        'Listen without advising',
        'Take on a task',
        'Do something distracting together',
      ],
      thanks: [
        'letting me talk it out',
        'taking something off my plate',
        'helping me switch off',
      ],
      insight: 'Your usual way of helping may differ from what your friend needs today.',
      ask: 'What help from me do you remember most?',
      plan: 'We’ll offer one specific kind of help and make it easy to ask for something else.',
    },
  },
]
