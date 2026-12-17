import type { Scenario } from './topics'

export const workTopics: Scenario[] = [
  {
    traits: [],
    discuss: false,
    thanksForResponse: true,
    ru: {
      title: 'Начало задачи',
      question: 'Что помогает вам приступить к новой задаче?',
      answers: [
        'Пример готового результата',
        'Короткое описание цели и ограничений',
        'Разговор о первом шаге',
      ],
      thanks: [
        'показываете, как может выглядеть результат',
        'помогаете увидеть цель',
        'помогаете сделать первый шаг',
      ],
      insight:
        'Один начинает с примера, другой с вопроса о цели. Вместе легче заметить, где пример не подходит для новой задачи.',
      ask: 'Что вам нужно знать, прежде чем начать?',
      plan: 'Перед следующей задачей запишем цель и одно ограничение. Уточним, нужен ли пример или короткий разговор.',
    },
    en: {
      title: 'Starting a task',
      question: 'What helps you get started on a task?',
      answers: [
        'An example of the finished result',
        'A brief goal and constraints',
        'A conversation about the first step',
      ],
      thanks: [
        'showing what the result could look like',
        'clarifying the goal',
        'helping me get started',
      ],
      insight:
        'One person starts with an example, another with the goal. Together you can spot where the example doesn’t quite fit.',
      ask: 'What do you need to know before you start?',
      plan:
        'For the next task we’ll write down the goal and one constraint, then check whether an example or a quick chat would help.',
    },
  },
  {
    traits: [],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Срочность',
      question: 'Что поможет отличить срочное сообщение от обычного?',
      answers: [
        'Конкретное время ответа',
        'Короткое объяснение, что остановилось',
        'Отдельный канал для срочных вопросов',
      ],
      thanks: [
        'указываете срок ответа',
        'объясняете, на что влияет задержка',
        'отделяете срочные вопросы от остальных',
      ],
      insight:
        'Слово «срочно» может означать и пять минут, и конец дня. Неясный срок постоянно отвлекает от другой работы.',
      ask: 'Как обозначить, что без ответа нельзя двигаться дальше?',
      plan:
        'В срочном запросе укажем, что остановилось и к какому времени нужен ответ. Договоримся, куда его отправить.',
    },
    en: {
      title: 'Urgency',
      question: 'What makes an urgent message stand out?',
      answers: [
        'A specific reply time',
        'A short explanation of what’s blocked',
        'A separate channel for urgent requests',
      ],
      thanks: [
        'giving a clear reply time',
        'explaining what depends on my reply',
        'separating urgent requests from routine ones',
      ],
      insight:
        '“Urgent” might mean five minutes or the end of the day. A vague deadline can keep pulling attention away from other work.',
      ask: 'How should we signal that work can’t continue without a reply?',
      plan: 'For urgent requests we’ll say what’s blocked and when we need a reply. We’ll agree where to send them.',
    },
  },
  {
    traits: [],
    discuss: false,
    thanksForResponse: true,
    ru: {
      title: 'Встречи',
      question: 'Как вам удобнее принять решение вдвоём?',
      answers: [
        'Обменяться предложениями письменно',
        'Созвониться на десять минут',
        'Заранее прочитать варианты и обсудить спорное',
      ],
      thanks: [
        'даёте время обдумать предложение',
        'помогаете быстро обсудить вопрос',
        'помогаете сосредоточиться на разногласиях',
      ],
      insight:
        'Кому-то проще увидеть решение в тексте, кому-то — услышать возражения вживую. Договориться о форме можно до встречи.',
      ask: 'Какой вопрос мы хотим закрыть к концу обсуждения?',
      plan:
        'Для следующего решения сначала запишем вопрос. Если переписки окажется мало, обсудим его десять минут и зафиксируем итог.',
    },
    en: {
      title: 'Meetings',
      question: 'How would you prefer to make a decision together?',
      answers: [
        'Exchange written proposals',
        'Have a ten-minute call',
        'Read options first and discuss open issues',
      ],
      thanks: [
        'giving me time to consider a proposal',
        'helping us talk it through quickly',
        'focusing on the unresolved issues',
      ],
      insight:
        'A written outline can make an answer clearer. Hearing objections live can do the same. You can agree on the format beforehand.',
      ask: 'What question should we be able to answer by the end?',
      plan:
        'We’ll write down the decision we need. If messages aren’t enough, we’ll talk for ten minutes and record the outcome.',
    },
  },
  {
    traits: [],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Сроки',
      question: 'Когда вам важно узнать о риске задержки?',
      answers: [
        'При первых сомнениях',
        'Когда понятен масштаб задержки',
        'На ближайшей договорённой сверке',
      ],
      thanks: [
        'заранее отмечаете риск',
        'помогаете оценить последствия',
        'поддерживаете предсказуемый ритм',
      ],
      insight:
        'Раннее предупреждение может быть полезным, даже если точный новый срок пока неизвестен. Важно отличать риск от уже случившейся задержки.',
      ask: 'Что я могу сделать, если узнаю о риске сегодня?',
      plan:
        'При первом риске укажем, что может измениться и когда сможем уточнить срок. Не будем выдавать предположение за обещание.',
    },
    en: {
      title: 'Deadlines',
      question: 'When would you like to hear about a possible delay?',
      answers: [
        'At the first sign of risk',
        'Once the size of the delay is clear',
        'At our next agreed check-in',
      ],
      thanks: [
        'flagging risks early',
        'helping me gauge the impact',
        'keeping updates predictable',
      ],
      insight:
        'An early warning can help even without a revised date. It matters whether the delay is possible or already certain.',
      ask: 'What could I do differently if I knew about the risk today?',
      plan:
        'At the first sign of risk we’ll say what might change and when we can update the estimate. We’ll distinguish estimates from commitments.',
    },
  },
  {
    traits: [],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Когда работа встала',
      question: 'Задача застопорилась. Какая помощь коллеги будет полезна?',
      answers: [
        'Задать уточняющие вопросы',
        'Показать похожий пример',
        'Разобрать один шаг вместе',
      ],
      thanks: [
        'помогаете сформулировать затруднение',
        'находите подходящий пример',
        'помогаете пройти трудный шаг',
      ],
      insight:
        'Готовое решение экономит время, а иногда мешает разобраться самому. Уточните, в каком месте нужна помощь.',
      ask: 'Какую часть задачи вам важно довести до конца самостоятельно?',
      plan: 'Прежде чем подключаться, спросим, что полезнее — вопросы, пример или один совместный шаг.',
    },
    en: {
      title: 'Getting unstuck',
      question: 'You’re stuck on a task. What would help most from a colleague?',
      answers: [
        'Ask clarifying questions',
        'Show a similar example',
        'Work through one step together',
      ],
      thanks: [
        'helping me describe the obstacle',
        'finding a useful example',
        'helping me through a difficult step',
      ],
      insight: 'A ready-made solution can save time or get in the way of learning. Find out where support is wanted.',
      ask: 'Which part would you like to finish yourself?',
      plan: 'Before stepping in we’ll ask what would help most — questions, an example or one step together.',
    },
  },
  {
    traits: [],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Обратная связь',
      question: 'Как вам удобнее получить замечания к черновику?',
      answers: [
        'Комментарии прямо в тексте',
        'Личный разговор',
        'Сначала один главный вопрос',
      ],
      thanks: [
        'оставляете точные комментарии прямо в тексте',
        'находите время обсудить правки лично',
        'предлагаете начать с главного',
      ],
      insight: 'Длинный список мелких замечаний может скрыть единственную правку, без которой результат не примут.',
      ask: 'Как отличить обязательную правку от пожелания?',
      plan:
        'В следующем отзыве отдельно отметим, что обязательно исправить, а что можно оставить на усмотрение автора.',
    },
    en: {
      title: 'Feedback',
      question: 'How would you like feedback on a draft?',
      answers: [
        'Comments in the document',
        'A private conversation',
        'Start with one main question',
      ],
      thanks: [
        'leaving precise comments in the draft',
        'making time for a private review',
        'suggesting we start with the priority',
      ],
      insight: 'A long list of small edits can hide the one change the work needs before it can be accepted.',
      ask: 'How will we tell a required change from a suggestion?',
      plan: 'In our next review we’ll separate required changes from suggestions that are up to the author.',
    },
  },
  {
    traits: [],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'После работы',
      question: 'Как лучше передать несрочный вопрос после вашего рабочего дня?',
      answers: [
        'Отложить отправку до утра',
        'Оставить в списке задач',
        'Написать с пометкой «ответ завтра»',
      ],
      thanks: [
        'бережёте время на отдых',
        'собираете вопросы в одном месте',
        'уточняете, что ответ можно отложить',
      ],
      insight: 'Время отправки не всегда означает время ожидаемого ответа. Лучше заранее снять двусмысленность.',
      ask: 'Какой способ связи позволит вам спокойно закончить день?',
      plan: 'На этой неделе несрочные вопросы оставляем до следующего рабочего дня. Уточним, куда их складывать.',
    },
    en: {
      title: 'After hours',
      question: 'Where should a routine question go after your working day ends?',
      answers: [
        'Schedule it for the morning',
        'Add it to the task list',
        'Send it marked “reply tomorrow”',
      ],
      thanks: [
        'protecting time off',
        'keeping questions in one place',
        'making it clear a reply can wait',
      ],
      insight:
        'The time a message is sent may say little about when an answer is expected. Clarifying that can take the pressure off.',
      ask: 'What would help you switch off at the end of the day?',
      plan: 'Routine questions can wait until the next working day. We’ll agree where to leave them this week.',
    },
  },
  {
    traits: [],
    discuss: false,
    ru: {
      title: 'Промежуточный результат',
      question: 'Когда вам полезнее показать свою работу?',
      answers: [
        'Как только появился набросок',
        'Когда готов один законченный фрагмент',
        'После самостоятельной проверки',
      ],
      thanks: [
        'рано показываете направление',
        'даёте посмотреть на готовый фрагмент',
        'проверяете работу перед передачей',
      ],
      insight:
        'Набросок помогает проверить направление, а готовая часть — качество исполнения. Без пояснения их легко оценить по одной мерке.',
      ask: 'О чём вы хотите получить отзыв именно на этом этапе?',
      plan:
        'Перед показом укажем стадию работы и один вопрос к коллеге. То, что ещё не готово к проверке, отметим отдельно.',
    },
    en: {
      title: 'Work in progress',
      question: 'When do you prefer to show your work?',
      answers: [
        'As soon as I have a sketch',
        'When one section is complete',
        'After my own review',
      ],
      thanks: [
        'showing the direction early',
        'sharing a finished section',
        'checking your work before handing it over',
      ],
      insight:
        'A sketch helps test direction. A finished section shows execution. Without context both may be judged by the same standard.',
      ask: 'What would you like feedback on at this stage?',
      plan: 'When sharing work we’ll name the stage and one question. We’ll flag anything that isn’t ready for review.',
    },
  },
  {
    traits: [],
    discuss: true,
    thanksForResponse: true,
    ru: {
      title: 'Передача задачи',
      question: 'Как вам удобнее принять задачу от коллеги?',
      answers: [
        'Получить список следующих шагов',
        'Увидеть текущее состояние и открытые вопросы',
        'Вместе пройти путь от начала до результата',
      ],
      thanks: [
        'ясно описываете следующие шаги',
        'показываете, что пока не решено',
        'помогаете увидеть работу целиком',
      ],
      insight: 'Отправитель может считать передачу завершённой, пока получатель ещё выясняет, что от него ждут.',
      ask: 'Как мы поймём, что ответственность перешла к другому?',
      plan: 'При передаче назовём следующий шаг и дождёмся подтверждения, кто его берёт и к какому сроку.',
    },
    en: {
      title: 'Handoffs',
      question: 'How would you like to take over a task?',
      answers: [
        'Get a list of next steps',
        'See the current state and open questions',
        'Walk through the whole process together',
      ],
      thanks: [
        'spelling out next steps',
        'pointing out open issues',
        'helping me see the full process',
      ],
      insight: 'The sender may consider a handoff complete while the receiver is still working out what is expected.',
      ask: 'How will we know who owns the next step?',
      plan: 'At handoff we’ll name the next step and confirm who will take it and by when.',
    },
  },
  {
    traits: [],
    discuss: false,
    thanksForResponse: true,
    ru: {
      title: 'Признание вклада',
      question: 'Как отметить ваш вклад в общее дело?',
      answers: [
        'Поблагодарить лично',
        'Упомянуть вклад при команде с моего согласия',
        'Показать, что изменилось благодаря работе',
      ],
      thanks: [
        'замечаете вклад в личном разговоре',
        'спрашиваете перед публичной благодарностью',
        'показываете, чем помогла работа',
      ],
      insight:
        'Публичная похвала подходит не всем. Конкретное описание результата помогает понять, какой вклад оказался ценным.',
      ask: 'Какую часть вашей работы чаще всего не замечают?',
      plan:
        'В конце недели каждый назовёт одно действие коллеги и объяснит, что оно позволило сделать. Начнём с личного сообщения.',
    },
    en: {
      title: 'Recognition',
      question: 'How would you like your contribution acknowledged?',
      answers: [
        'A private thank-you',
        'Credit in the team with my permission',
        'Show what changed because of my work',
      ],
      thanks: [
        'acknowledging contributions privately',
        'asking before giving public credit',
        'showing the impact of the work',
      ],
      insight: 'Public praise doesn’t suit everyone. A specific outcome can show which contribution made a difference.',
      ask: 'What part of your work often goes unseen?',
      plan:
        'At the end of the week we’ll each name one action by the other person and what it made possible. We’ll start privately.',
    },
  },
  {
    traits: [],
    discuss: false,
    ru: {
      title: 'Помочь коллеге',
      question: 'Что вы обычно делаете, когда коллега застрял на задаче?',
      answers: [
        'Задаю уточняющие вопросы',
        'Показываю похожий пример',
        'Предлагаю вместе пройти один шаг',
      ],
      thanks: [
        'помогаете точнее поставить вопрос',
        'делитесь примером',
        'разбираете со мной сложный шаг',
      ],
      insight:
        'Если коллега ждёт пример, дополнительные вопросы могут казаться проверкой. Объясните, зачем уточняете детали.',
      ask: 'В какой момент моя помощь стала бы лишней?',
      plan: 'Предлагая помощь, обозначим один шаг и спросим, подходит ли он. После него вернём решение автору задачи.',
    },
    en: {
      title: 'Helping a colleague',
      question: 'How do you usually help when a colleague gets stuck?',
      answers: [
        'Ask clarifying questions',
        'Show a similar example',
        'Offer to work through one step together',
      ],
      thanks: [
        'helping me refine the question',
        'sharing an example',
        'walking through a tricky step with me',
      ],
      insight: 'If someone expects an example, questions can feel like a test. Explaining why you ask can help.',
      ask: 'At what point would my help become unnecessary?',
      plan:
        'We’ll suggest one step, check that it’s welcome and then let the person doing the task decide what comes next.',
    },
  },
]
