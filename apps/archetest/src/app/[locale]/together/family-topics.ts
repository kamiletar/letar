import type { Scenario } from './topics'

export const familyTopics: Scenario[] = [
  {
    traits: [
      'DEP',
      'SZD',
    ],
    discuss: false,
    ru: {
      title: 'На связи',
      question: 'Как вам удобнее поддерживать связь с родными?',
      answers: [
        'Коротко переписываться по ходу дня',
        'Созваниваться в назначенное время',
        'Писать, когда есть новости',
      ],
      thanks: [
        'делишься мелочами дня',
        'оставляешь время для разговора',
        'пишешь о важном',
      ],
      insight:
        'Для одного короткое «как дела?» означает заботу. У другого ежедневные вопросы могут вызывать чувство, что пора отчитаться.',
      ask: 'Как часто тебе хочется созваниваться, когда всё хорошо?',
      plan: 'Выберем один удобный момент для звонка на этой неделе и заранее уточним, сколько времени есть у каждого.',
    },
    en: {
      title: 'Keeping in touch',
      question: 'How do you like to stay in touch with family?',
      answers: [
        'Short messages during the day',
        'Calls at agreed times',
        'Writing when there is news',
      ],
      thanks: [
        'sharing small moments',
        'making time to talk',
        'keeping me up to date',
      ],
      insight: 'A daily check-in can feel caring to one person and like an obligation to report back to another.',
      ask: 'How often would you like to talk when things are going well?',
      plan: 'We’ll choose a good time for a call this week and check how long each of us has.',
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
      title: 'Визиты',
      question: 'Как лучше договориться о визите к вам?',
      answers: [
        'Выбрать день заранее',
        'Позвонить в тот же день',
        'Подождать моего приглашения',
      ],
      thanks: [
        'заранее уточняешь планы',
        'спрашиваешь, удобно ли сегодня',
        'оставляешь мне право пригласить',
      ],
      insight: 'Даже желанный гость иногда приходит в момент, когда нет сил на общение.',
      ask: 'За сколько времени мне лучше спросить о встрече?',
      plan: 'Перед визитом дождёмся явного приглашения или подтверждения. Если ответа нет, перенесём встречу.',
    },
    en: {
      title: 'Visits',
      question: 'How should family arrange a visit to your place?',
      answers: [
        'Pick a day in advance',
        'Call on the day',
        'Wait for my invitation',
      ],
      thanks: [
        'checking plans early',
        'asking if today works',
        'letting me invite you',
      ],
      insight: 'Even a welcome visitor can arrive when someone has little energy left for company.',
      ask: 'How far ahead should I ask about visiting?',
      plan: 'Before visiting we’ll wait for an invitation or confirmation. Without an answer we’ll find another time.',
    },
  },
  {
    traits: [
      'OBC',
      'DEP',
    ],
    discuss: false,
    ru: {
      title: 'Общие дела',
      question: 'Предстоит семейная встреча. Как вам удобнее участвовать?',
      answers: [
        'Взять на себя одно дело целиком',
        'Вместе составить список и разделить дела',
        'Помочь на месте',
      ],
      thanks: [
        'доводишь дело до конца',
        'помогаешь разделить хлопоты',
        'подключаешься на месте',
      ],
      insight:
        'За привычной ролью организатора легко не заметить часы подготовки. Иногда хочется просто прийти гостем.',
      ask: 'Что ты обычно делаешь для всех без напоминаний?',
      plan: 'Назовём по одной незаметной задаче к следующей встрече и решим, кто готов её взять.',
    },
    en: {
      title: 'Shared tasks',
      question: 'A family gathering is coming up. How would you like to help?',
      answers: [
        'Own one task from start to finish',
        'Make and divide a list together',
        'Help on the day',
      ],
      thanks: [
        'seeing a task through',
        'sharing the planning',
        'lending a hand on the day',
      ],
      insight:
        'Hours of preparation can disappear behind a familiar role. Sometimes the organiser would like to arrive as a guest.',
      ask: 'What do you usually do for everyone without being asked?',
      plan: 'We’ll each name one overlooked task for the next gathering and decide who can take it on.',
    },
  },
  {
    traits: [
      'SZT',
      'HIS',
    ],
    discuss: false,
    ru: {
      title: 'Традиции',
      question: 'Что вам хочется сохранить в семейном празднике?',
      answers: [
        'Знакомый ритуал',
        'Возможность собраться в любой удобный день',
        'Свободу придумать что-то новое',
      ],
      thanks: [
        'бережёшь нашу историю',
        'ищешь удобное для всех время',
        'приносишь свежие идеи',
      ],
      insight:
        'Иногда дорога сама традиция, а иногда — редкая возможность увидеться. Если назвать главное, остальное проще менять.',
      ask: 'Без какой детали праздник был бы совсем другим?',
      plan: 'Выберем одну традицию, которую оба хотим сохранить. Остальные детали оставим на усмотрение участников.',
    },
    en: {
      title: 'Traditions',
      question: 'What do you most want to keep about a family celebration?',
      answers: [
        'A familiar ritual',
        'The chance to meet on any convenient day',
        'Freedom to try something new',
      ],
      thanks: [
        'keeping our history alive',
        'finding a time that works',
        'bringing fresh ideas',
      ],
      insight:
        'Sometimes the ritual matters most. Sometimes it’s the rare chance to meet. Naming what matters makes the rest easier to change.',
      ask: 'Which detail would you really miss?',
      plan: 'We’ll pick one tradition we both want to keep and leave the remaining details open.',
    },
  },
  {
    traits: [
      'DEP',
      'AVD',
    ],
    discuss: true,
    ru: {
      title: 'Помощь родных',
      question: 'Когда у вас много забот, какая помощь родных кстати?',
      answers: [
        'Выслушать, как у меня дела',
        'Взять одно дело по моей просьбе',
        'Спросить позже, как всё прошло',
      ],
      thanks: [
        'говоришь о том, что тебя волнует',
        'подсказываешь, какую задачу можно взять',
        'даёшь знать, когда лучше вернуться к разговору',
      ],
      insight: 'Даже полезная помощь может лишить человека выбора, если всё уже сделали за него.',
      ask: 'С чем тебе сейчас удобно принять помощь?',
      plan: 'Спросим, какая помощь нужна. Прежде чем брать дело на себя, дождёмся согласия.',
    },
    en: {
      title: 'Receiving help',
      question: 'When you’re juggling a lot, what help from family feels useful?',
      answers: [
        'Listen to how I’m doing',
        'Take on a task I request',
        'Check in later to see how it went',
      ],
      thanks: [
        'sharing what’s on your mind',
        'telling me which task would help',
        'letting me know when to follow up',
      ],
      insight: 'Even useful help can take a choice away if everything is already done on someone’s behalf.',
      ask: 'What would you welcome help with right now?',
      plan: 'We’ll ask what help is wanted and wait for a yes before taking over a task.',
    },
  },
  {
    traits: [
      'PAR',
      'BOR',
    ],
    discuss: true,
    ru: {
      title: 'Старый спор',
      question: 'В разговоре снова всплыл давний спор. Как поступить?',
      answers: [
        'Вернуться к сегодняшнему вопросу',
        'Отложить спор до личной беседы',
        'Оставить эту тему в прошлом',
      ],
      thanks: [
        'возвращаешь разговор к делу',
        'предлагаешь поговорить без зрителей',
        'напоминаешь, что можно закрыть тему',
      ],
      insight: 'Семейная история даёт много примеров для спора. Не все из них помогают решить сегодняшний вопрос.',
      ask: 'Что нам важно решить именно сегодня?',
      plan:
        'Если всплывёт старый спор, спросим друг друга, нужно ли его продолжать. Для паузы достаточно просьбы одного.',
    },
    en: {
      title: 'Old disagreements',
      question: 'An old dispute comes up again. What would you prefer?',
      answers: [
        'Return to today’s issue',
        'Save it for a private talk',
        'Leave this subject in the past',
      ],
      thanks: [
        'bringing us back to the point',
        'suggesting a private conversation',
        'reminding me we can drop the subject',
      ],
      insight:
        'Family history supplies plenty of examples for an argument. Only some of them help with today’s decision.',
      ask: 'What do we actually need to decide today?',
      plan: 'If an old dispute comes up, we’ll check whether we both want to continue. Either person can call a pause.',
    },
  },
  {
    traits: [
      'AVD',
      'ANT',
    ],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Советы',
      question: 'Вы рассказываете о своём решении. Как лучше отреагировать родным?',
      answers: [
        'Спросить, нужен ли совет',
        'Поделиться похожим опытом, если попрошу',
        'Просто принять мой выбор',
      ],
      thanks: [
        'уточняешь, нужны ли идеи',
        'делишься опытом по просьбе',
        'уважаешь мой выбор',
      ],
      insight: 'Желание уберечь от ошибки может прозвучать как сомнение в самостоятельности другого.',
      ask: 'Как понять, что решение уже принято?',
      plan:
        'Перед советом спросим «Хочешь узнать моё мнение?» Если ответ отрицательный, оставим решение за тем, кого оно касается.',
    },
    en: {
      title: 'Advice',
      question: 'You tell a relative about a decision. What response would you welcome?',
      answers: [
        'Ask whether I want advice',
        'Share a similar experience if I ask',
        'Just accept my choice',
      ],
      thanks: [
        'checking whether I want ideas',
        'sharing experience when asked',
        'respecting my choice',
      ],
      insight: 'Wanting to prevent a mistake can sound like doubting someone’s ability to decide.',
      ask: 'How can I tell when the decision is already made?',
      plan:
        'Before giving advice we’ll ask “Would you like my opinion?” If the answer is no, we’ll respect that choice.',
    },
  },
  {
    traits: [
      'PAR',
      'HIS',
    ],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Семейный чат',
      question: 'Как делиться вашими новостями с остальными родными?',
      answers: [
        'Я расскажу сам или сама',
        'Спросить меня перед отправкой',
        'Вместе выбрать, что сообщить',
      ],
      thanks: [
        'оставляешь за мной право сообщить новость',
        'спрашиваешь перед публикацией',
        'обсуждаешь со мной формулировки',
      ],
      insight: 'У хорошей новости тоже есть автор. Иногда важно самому выбрать момент и слова.',
      ask: 'Что из нашей беседы должно остаться между нами?',
      plan: 'Не будем пересылать чужие новости или фото в семейный чат без разрешения.',
    },
    en: {
      title: 'Family chat',
      question: 'How should your news reach the rest of the family?',
      answers: [
        'Let me tell them myself',
        'Ask before sending anything',
        'Decide together what to share',
      ],
      thanks: [
        'letting me break my own news',
        'asking before posting',
        'choosing the wording with me',
      ],
      insight: 'Even happy news belongs to someone. Choosing when and how to tell it can matter.',
      ask: 'What should stay between us?',
      plan: 'We’ll ask permission before forwarding someone else’s news or photos to the family chat.',
    },
  },
  {
    traits: [
      'OBC',
      'PAR',
    ],
    discuss: true,
    ru: {
      title: 'Общий подарок',
      question: 'Как удобнее договориться о подарке от семьи?',
      answers: [
        'Сначала обсудить предел расходов',
        'Предложить участие по желанию',
        'Вместо денег вложить время',
      ],
      thanks: [
        'учитываешь расходы',
        'даёшь возможность отказаться',
        'помнишь о ценности времени',
      ],
      insight:
        'Одинаковая сумма может означать разную нагрузку для каждого. Часть заботы о подарке вообще не связана с деньгами.',
      ask: 'Как тебе удобно участвовать, если хочется присоединиться?',
      plan: 'Перед покупкой каждый сам выберет, участвовать ли деньгами, временем или в этот раз пропустить.',
    },
    en: {
      title: 'A shared gift',
      question: 'How would you arrange a family gift?',
      answers: [
        'Discuss a spending limit first',
        'Make contributions optional',
        'Contribute time instead of money',
      ],
      thanks: [
        'considering the cost',
        'making it easy to opt out',
        'valuing time as a contribution',
      ],
      insight:
        'The same amount can feel different to each person. Some of the work of giving a gift costs time instead.',
      ask: 'If you want to join in, what would suit you?',
      plan: 'Before buying anything we’ll each decide whether to contribute money, time or sit this one out.',
    },
  },
  {
    traits: [
      'NAR',
      'SZT',
    ],
    discuss: false,
    thanksForResponse: true,
    ru: {
      title: 'Новое увлечение',
      question: 'У вас появилось новое увлечение. Чего хочется от родных?',
      answers: [
        'Чтобы спросили, как всё началось',
        'Чтобы пришли посмотреть',
        'Чтобы дали попробовать в своём темпе',
      ],
      thanks: [
        'интересуешься началом истории',
        'приходишь поддержать',
        'даёшь мне время освоиться',
      ],
      insight: 'Те, кто знает нас давно, иногда последними замечают, что наши интересы изменились.',
      ask: 'Чему ты сейчас учишься просто для себя?',
      plan: 'Каждый расскажет об одном нынешнем интересе. Не будем сравнивать его с тем, чем человек увлекался раньше.',
    },
    en: {
      title: 'New interests',
      question: 'You’ve taken up a new interest. What would you like from family?',
      answers: [
        'Ask how it started',
        'Come and see it',
        'Let me try it at my own pace',
      ],
      thanks: [
        'asking how it began',
        'showing up for me',
        'giving me time to learn',
      ],
      insight: 'People who have known us for years can be the last to notice that our interests have changed.',
      ask: 'What are you learning just for yourself these days?',
      plan: 'We’ll each share a current interest and let it stand on its own without comparing it with old hobbies.',
    },
  },
  {
    traits: [
      'DEP',
      'OBC',
    ],
    discuss: false,
    ru: {
      title: 'Предложить помощь',
      question: 'Как вы обычно помогаете родному человеку, когда дел много?',
      answers: [
        'Слушаю, что происходит',
        'Беру одно дело по просьбе',
        'Через время спрашиваю, как всё прошло',
      ],
      thanks: [
        'выслушиваешь меня',
        'подхватываешь дело по просьбе',
        'помнишь и спрашиваешь потом',
      ],
      insight: 'Иногда последующий звонок значит не меньше, чем помощь в первый день.',
      ask: 'Какая моя помощь действительно облегчила тебе день?',
      plan: 'Назовём, сколько времени готовы уделить помощи на этой неделе, и спросим, пригодится ли она.',
    },
    en: {
      title: 'Offering help',
      question: 'How do you usually help a busy relative?',
      answers: [
        'Listen to what’s happening',
        'Take on a task at their request',
        'Check back later',
      ],
      thanks: [
        'hearing me out',
        'stepping in when asked',
        'remembering to follow up',
      ],
      insight: 'A call a few days later can matter as much as help on the first day.',
      ask: 'What have I done that made your day easier?',
      plan: 'We’ll say how much time we can offer this week and ask whether it would help.',
    },
  },
]
