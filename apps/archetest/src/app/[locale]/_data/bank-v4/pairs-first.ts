import type { BankChange } from './changes'

/** Редакции аудита B. Изменение наблюдаемого поведения требует нового ID. */
export const auditPairsFirst: readonly BankChange[] = [
  {
    kind: 'replacement',
    originalNumber: 1087,
    originalId: 'c448459f0f3895d5d3969ffc6',
    newId: 'v4-c448459f0f3895d5d3969ffc6',
    reason: 'Мотив участия в жюри отделён от решения при конфликте интересов.',
    scenario:
      'Как вы поступите, если на школьном конкурсе талантов вам предстоит оценивать выступление ребёнка близкого друга?',
    scenarioEn: 'What would you do if you were judging a school talent show and had to score a close friend’s child?',
    options: [
      {
        text: 'Предупрежу жюри и передам оценку другому судье',
        textEn: 'I’d tell the panel and ask another judge to score the performance',
        scoring: {
          OBC: 2,
        },
      },
      {
        text: 'Подниму оценку, чтобы не испортить отношения с другом',
        textEn: 'I’d give a higher score to avoid damaging the friendship',
        scoring: {
          DEP: 3,
        },
      },
      {
        text: 'Публично объясню, почему моя оценка убедительнее мнения остальных судей',
        textEn: 'I’d publicly explain why my assessment is more convincing than the other judges’',
        scoring: {
          NAR: 2,
          HIS: 2,
        },
      },
      {
        text: 'Попрошу заменить меня во всём конкурсе: не хочу, чтобы жюри потом обсуждало меня',
        textEn:
          'I’d ask to be replaced for the whole contest. I don’t want the other judges talking about me afterward',
        scoring: {
          AVD: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 645,
    originalId: 'c835cbec95f149057ecbfe3ae',
    newId: 'v4-c835cbec95f149057ecbfe3ae',
    reason: 'От решения участвовать переходим к выбору подачи конкретной сцены.',
    scenario: 'Как вы сыграете сцену, в которой ваш персонаж открыто обманывает другого героя?',
    scenarioEn: 'How would you play a scene in which your character openly deceives another character?',
    options: [
      {
        text: 'Подчеркну, что мой герой наслаждается тем, как легко удаётся обман',
        textEn: 'I’d show how much my character enjoys getting away with the deception',
        scoring: {
          ANT: 3,
        },
      },
      {
        text: 'Попрошу убрать эту сцену. Боюсь, что зрители перенесут реакцию на героя на меня',
        textEn: 'I’d ask to cut the scene. I’m afraid the audience will judge me for what my character does',
        scoring: {
          AVD: 3,
        },
      },
      {
        text: 'Предложу подать эту сцену как момент, когда мой герой оказывается умнее всех',
        textEn: 'I’d suggest playing it as the moment my character proves smarter than everyone else',
        scoring: {
          NAR: 3,
        },
      },
      {
        text: 'Сыграю с яркими паузами и жестами, чтобы зрители не могли отвести взгляд',
        textEn: 'I’d use dramatic pauses and gestures to keep every eye on me',
        scoring: {
          HIS: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1060,
    originalId: 'cb4c926c026213c991cac871a',
    newId: 'v4-cb4c926c026213c991cac871a',
    reason: 'Вопрос о договорённости после первой реакции отделён от самой эмоции.',
    scenario: 'Как вы обсудите с партнёром просьбу о большем личном пространстве на следующий день?',
    scenarioEn: 'How would you discuss your partner’s request for more personal space the next day?',
    options: [
      {
        text: 'Буду снова и снова спрашивать, собирается ли партнёр меня оставить',
        textEn: 'I’d keep asking whether my partner is planning to leave me',
        scoring: {
          BOR: 3,
          DEP: 1,
        },
      },
      {
        text: 'Предложу договориться, какие вечера каждый проводит сам по себе',
        textEn: 'I’d suggest agreeing on which evenings each of us spends on our own',
        scoring: {
          SZD: 2,
          OBC: 1,
        },
      },
      {
        text: 'Скажу, что после всего, что я делаю для нас, партнёру следовало бы уступить мне',
        textEn: 'I’d say that after everything I do for us, my partner ought to give way',
        scoring: {
          NAR: 2,
        },
      },
      {
        text: 'Спрошу, что именно я делаю не так, и предложу подстроиться',
        textEn: 'I’d ask what I’m doing wrong and offer to adjust',
        scoring: {
          AVD: 2,
          DEP: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 298,
    originalId: 'c104ab70feba334ab56f7d24e',
    newId: 'v4-c104ab70feba334ab56f7d24e',
    reason: 'Первое действие после первоначальной реакции отделено от описания самой эмоции.',
    scenario: 'Что вы скорее всего сделаете позже в тот же день, узнав о новых отношениях бывшего партнёра?',
    scenarioEn: 'What are you most likely to do later that day after learning that your ex is in a new relationship?',
    options: [
      {
        text: 'Несколько раз начну писать сообщение и удалю его: то скучаю, то злюсь',
        textEn:
          'I’d start and delete a message several times, going back and forth between missing them and feeling angry',
        scoring: {
          BOR: 3,
        },
      },
      {
        text: 'Скрою общие обновления: боюсь снова сравнивать себя с другими и чувствовать себя хуже',
        textEn: 'I’d hide mutual updates. I’m afraid I’ll compare myself with others and feel inferior again',
        scoring: {
          AVD: 3,
        },
      },
      {
        text: 'Опубликую недавний успех, чтобы было видно, кто из нас в выигрыше',
        textEn: 'I’d post about a recent success to show which of us is doing better',
        scoring: {
          NAR: 3,
        },
      },
      {
        text: 'Займусь обычными делами и не стану возвращаться к этой новости',
        textEn: 'I’d go about my day without revisiting the news',
        scoring: {
          SZD: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 640,
    originalId: 'c2627b57e45465762f0bf7954',
    newId: 'v4-c2627b57e45465762f0bf7954',
    reason: 'Вместо общего самоописания один наблюдаемый выбор роли в новой группе.',
    scenario: 'Когда вы впервые приходите на занятие в небольшую группу, куда вам хочется сесть?',
    scenarioEn: 'When you join a small class for the first time, where would you prefer to sit?',
    options: [
      {
        text: 'У края, чтобы меня точно не вызвали отвечать перед всеми',
        textEn: 'At the edge, so I’m less likely to be called on in front of everyone',
        scoring: {
          AVD: 3,
        },
      },
      {
        text: 'На любое свободное место, даже если преподаватель просит садиться по списку',
        textEn: 'Wherever there’s a free spot, even if the instructor asks us to follow a seating list',
        scoring: {
          ANT: 3,
        },
      },
      {
        text: 'Туда, куда интуитивно потянет. Для меня это бывает знаком, что место подходит',
        textEn: 'Wherever I feel drawn to. I sometimes take that as a sign the spot is right for me',
        scoring: {
          SZT: 3,
        },
      },
      {
        text: 'В центре: хочу, чтобы преподаватель сразу меня выделил',
        textEn: 'In the center. I want the instructor to single me out right away',
        scoring: {
          NAR: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1268,
    originalId: 'c354af56d26eeafb28165fd49',
    newId: 'v4-c354af56d26eeafb28165fd49',
    reason: 'От первой интерпретации переходим к следующему сообщению и способу уточнить смысл.',
    scenario:
      'Что вы напишете другу после его короткого «ок», если вам по-прежнему важно прояснить, как он понял ваше сообщение?',
    scenarioEn:
      'What would you write after a friend replies with a brief “OK” if you still want to clarify how they took your message?',
    options: [
      {
        text: '«Я столько времени это объясняю. Мог бы ответить подробнее»',
        textEn: '“I spent a lot of time explaining this. You could at least give me a fuller reply.”',
        scoring: {
          NAR: 2,
        },
      },
      {
        text: '«Я не понимаю: ты согласен или больше не хочешь об этом говорить? Мне важно знать сейчас»',
        textEn: '“I can’t tell if you agree or just don’t want to talk about it. I need to know now.”',
        scoring: {
          BOR: 3,
          BAR: 1,
        },
      },
      {
        text: '«Дашь знать, как ты понял моё сообщение, когда будет время?»',
        textEn: '“When you have time, could you tell me how you understood my message?”',
        scoring: {
          OBC: 2,
        },
      },
      {
        text: 'Ничего не напишу: боюсь, что ещё один вопрос будет выглядеть навязчиво',
        textEn: 'I wouldn’t write anything. I’m afraid another question will make me seem pushy',
        scoring: {
          AVD: 2,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1124,
    originalId: 'ca42d3b986f773c36717d6fa5',
    newId: 'v4-ca42d3b986f773c36717d6fa5',
    reason: 'Давление с просьбой изменить свой выбор отделено от повторения одной темы.',
    scenario:
      'Что вы скажете другу, который за ужином настойчиво просит вас впредь заказывать только растительные блюда?',
    scenarioEn:
      'What would you say to a friend who insists over dinner that you order only plant-based meals from now on?',
    options: [
      {
        text: '«Перестань решать за меня. Закажу то, что хочу»',
        textEn: '“Stop deciding for me. I’ll order whatever I want.”',
        scoring: {
          ANT: 3,
        },
      },
      {
        text: '«Хорошо, если тебе это важно. Не хочу, чтобы мы из-за этого поссорились»',
        textEn: '“Okay, if it matters to you. I don’t want us to fall out over it.”',
        scoring: {
          DEP: 3,
        },
      },
      {
        text: '«Давай каждый сам решит, что заказывать» — и вернусь к меню',
        textEn: '“Let’s each decide what we want to order,” and I’d go back to the menu',
        scoring: {
          SZD: 2,
        },
      },
      {
        text: '«Попробую и расскажу всем, как мне это удалось»',
        textEn: '“I’ll give it a try and tell everyone how I got on.”',
        scoring: {
          HIS: 2,
          DEP: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 129,
    originalId: 'cba05305fb9f757fdf3e1873c',
    newId: 'v4-cba05305fb9f757fdf3e1873c',
    reason: 'Внешний перенос уже согласованной встречи отделён от добровольного выбора режима.',
    scenario:
      'Как вы отреагируете, если за час до согласованной встречи её перенесут на завтра по технической причине?',
    scenarioEn:
      'How would you react if a confirmed meeting were moved to tomorrow for a technical reason an hour before it was due to start?',
    options: [
      {
        text: 'Мне сложно быстро перестроить уже расписанный день. Сначала пересоберу план',
        textEn: 'It’s hard to rearrange a day I’ve already planned. I’d rework my schedule first',
        scoring: {
          OBC: 3,
        },
      },
      {
        text: 'Решу на месте, чем заняться. Обычно я и так надолго ничего не планирую',
        textEn: 'I’d decide on the spot what to do. I rarely plan that far ahead anyway',
        scoring: {
          ANT: 2,
        },
      },
      {
        text: 'То спокойно займусь другим, то снова буду злиться на перенос',
        textEn: 'I’d switch between calmly doing something else and getting angry about the change again',
        scoring: {
          BOR: 3,
        },
      },
      {
        text: 'Стану выяснять, действительно ли причина техническая. Подозреваю, что от меня что-то скрывают',
        textEn:
          'I’d try to find out if the reason really was technical. I’d suspect someone was keeping something from me',
        scoring: {
          PAR: 3,
          BAR: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 710,
    originalId: 'c40f3e64e1aeaa8bfd39d391a',
    newId: 'v4-c40f3e64e1aeaa8bfd39d391a',
    reason: 'Личный выбор между двумя режимами отделён от вынужденного переноса.',
    scenario: 'Как вы организуете два свободных дня, если можете сами выбрать между расписанием и свободным режимом?',
    scenarioEn: 'How would you organize two free days if you could choose between a schedule and keeping things open?',
    options: [
      {
        text: 'Распишу оба дня по времени: без плана сложно расслабиться',
        textEn: 'I’d schedule both days. It’s hard to relax without a plan',
        scoring: {
          OBC: 3,
          BAR: 1,
        },
      },
      {
        text: 'Ничего заранее не закреплю. Хочу решать по ходу дела, когда и чем заняться',
        textEn: 'I wouldn’t commit to anything in advance. I want to decide what to do and when',
        scoring: {
          ANT: 3,
        },
      },
      {
        text: 'Оставлю время открытым: неожиданные совпадения часто подсказывают, чем заняться',
        textEn: 'I’d keep things open. Unexpected coincidences often point me toward something to do',
        scoring: {
          SZT: 3,
          BAR: 1,
        },
      },
      {
        text: 'Выберу самый простой режим и без волнения подстроюсь, если он поменяется',
        textEn: 'I’d choose whichever option takes the least effort and adjust without worrying if things change',
        scoring: {
          SZD: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1924,
    originalId: 'cmmy3n3sc00769l8usgu2',
    newId: 'v4-cmmy3n3sc00769l8usgu2',
    reason: 'Мотив выбора при известном составе отделён от реакции на приглашение.',
    scenario:
      'Согласитесь ли вы прийти на встречу выпускников, если знаете, что будут несколько бывших одноклассников, но близкие друзья не придут?',
    scenarioEn:
      'Would you attend a reunion if you knew several former classmates would be there, but none of your close friends could make it?',
    options: [
      {
        text: 'Не пойду. Боюсь, что расспросы о моей жизни только напомнят мне о неудачах',
        textEn: 'I wouldn’t go. I’m afraid questions about my life would only remind me of things that went wrong',
        scoring: {
          AVD: 2,
          DPR: 3,
        },
      },
      {
        text: 'Пойду. Мне хочется, чтобы одноклассники увидели, чего я добился',
        textEn: 'I’d go. I want my former classmates to see what I’ve achieved',
        scoring: {
          NAR: 2,
          HIS: 2,
        },
      },
      {
        text: 'Не пойду. С этими одноклассниками мне не о чем разговаривать',
        textEn: 'I wouldn’t go. I don’t have much to talk about with those classmates',
        scoring: {
          SZD: 3,
        },
      },
      {
        text: 'Пойду, если кто-нибудь из знакомых согласится встретить меня у входа',
        textEn: 'I’d go if someone I know agreed to meet me at the door',
        scoring: {
          DEP: 2,
          AVD: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1631,
    originalId: 'c532a64456ac1b2ff6b4a16d2',
    newId: 'v4-c532a64456ac1b2ff6b4a16d2',
    reason: 'Символическое самоописание заменено наблюдаемым выбором оформления предмета.',
    scenario: 'Как вы украсите обложку нового блокнота, которым будете пользоваться на занятиях?',
    scenarioEn: 'How would you decorate the cover of a new notebook you’ll use in class?',
    options: [
      {
        text: 'Оставлю однотонной: так блокнот спокойнее выглядит и не привлекает внимания',
        textEn: 'I’d leave it plain. It looks calmer that way and doesn’t draw attention',
        scoring: {
          SZD: 3,
        },
      },
      {
        text: 'Нарисую символ, который напоминал бы мне о чём-то важном, хотя другим его смысл будет неочевиден',
        textEn: 'I’d draw a symbol that reminds me of something important, even if others wouldn’t get its meaning',
        scoring: {
          SZT: 3,
        },
      },
      {
        text: 'Сделаю обложку заметной, чтобы среди всех сразу выделялся именно мой блокнот',
        textEn: 'I’d make it striking so my notebook stands out from everyone else’s',
        scoring: {
          NAR: 3,
        },
      },
      {
        text: 'Добавлю рисунок, который мы придумали вместе с близким человеком: он напоминает мне о нашей связи',
        textEn: 'I’d add a drawing someone close to me and I made together. It reminds me of our connection',
        scoring: {
          DEP: 3,
        },
      },
    ],
  },
]

export const firstPairDecisions = [
  [792, 1087],
  [268, 645],
  [217, 1060],
  [67, 298],
  [237, 640],
  [456, 1268],
  [586, 1124],
  [129, 710],
  [1592, 1924],
  [127, 1631],
] as const
