import type { BankChange } from './changes'

/** Редакции аудита B. Изменение наблюдаемого поведения требует нового ID. */
export const auditPairsSecond: readonly BankChange[] = [
  {
    kind: 'replacement',
    originalNumber: 734,
    originalId: 'cb329b7e4621f08ff8c83166e',
    newId: 'v4-cb329b7e4621f08ff8c83166e',
    reason: 'Действие с телескопом отделено от наблюдения за дождём и общего созерцания.',
    scenario: 'Что вы сделаете первым делом, если вам на вечер одолжат телескоп и покажут, как им пользоваться?',
    scenarioEn:
      'What would you do first if you borrowed a telescope for an evening and someone showed you how to use it?',
    options: [
      {
        text: 'Открою карту неба и попробую найти заранее выбранный объект',
        textEn: 'I’d open a sky map and try to locate an object I chose in advance',
        scoring: {
          OBC: 3,
        },
      },
      {
        text: 'Выберу объект, с которым связана легенда, и буду искать образы из этой истории',
        textEn: 'I’d choose an object associated with a legend and look for images from the story',
        scoring: {
          SZT: 3,
        },
      },
      {
        text: 'Буду наводить телескоп без цели, пока мне приятно смотреть в окуляр и оставаться в тишине',
        textEn: 'I’d move the telescope around without a target and enjoy some quiet time at the eyepiece',
        scoring: {
          SZD: 3,
        },
      },
      {
        text: 'Подготовлю кадр, чтобы показать знакомым, что удалось увидеть, и узнать их реакцию',
        textEn: 'I’d set up a shot to show people what I saw and find out how they react',
        scoring: {
          HIS: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 221,
    originalId: 'c618d5a0c3817e06e9f865035',
    newId: 'v4-c618d5a0c3817e06e9f865035',
    reason: 'Вместо интерпретации отдаления спрашиваем конкретный следующий шаг.',
    scenario: 'Что вы сделаете на этой неделе, если близкий друг стал реже писать и звать на встречи?',
    scenarioEn: 'What would you do this week if a close friend had been messaging and inviting you out less often?',
    options: [
      {
        text: 'Напишу коротко и спрошу, не задел ли я друга. Боюсь услышать, что он больше не хочет общаться',
        textEn:
          'I’d send a short message and ask whether I upset them. I’d be afraid to hear they no longer want to stay in touch',
        scoring: {
          AVD: 3,
          DEP: 1,
        },
      },
      {
        text: 'Спрошу общих знакомых, не говорит ли кто-нибудь обо мне за спиной',
        textEn: 'I’d ask mutual friends whether anyone has been talking about me behind my back',
        scoring: {
          PAR: 3,
        },
      },
      {
        text: 'Сначала потребую объяснений, а если мне быстро не ответят, захочу оборвать связь',
        textEn: 'I’d demand an explanation, then want to cut contact if they didn’t reply quickly',
        scoring: {
          BOR: 3,
          BAR: 1,
        },
      },
      {
        text: 'Предложу один удобный день для встречи и спокойно оставлю ответ за другом',
        textEn: 'I’d suggest one day that works for me and leave the decision with my friend',
        scoring: {
          SZD: 2,
          OBC: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1397,
    originalId: 'c9884e84c506297ea032b2e8a',
    newId: 'v4-c9884e84c506297ea032b2e8a',
    reason: 'Условия следующего приглашения отделены от переживания отмены и оценки честности.',
    scenario: 'Как вы договоритесь о следующей встрече с другом, который трижды отменял планы в последний момент?',
    scenarioEn:
      'How would you arrange your next meeting with a friend who has canceled at the last minute three times?',
    options: [
      {
        text: 'Скажу, что зарезервирую время только после подтверждения в день встречи',
        textEn: 'I’d say I won’t set aside the time unless they confirm on the day',
        scoring: {
          ANT: 2,
          OBC: 1,
        },
      },
      {
        text: 'Не буду ничего предлагать. Теперь пусть сам докажет, что заслуживает моего времени',
        textEn: 'I wouldn’t suggest anything. It’s their turn to prove they deserve my time',
        scoring: {
          NAR: 2,
        },
      },
      {
        text: 'Не поставлю условий: боюсь, что стоит заговорить об отменах, и встречи прекратятся совсем',
        textEn:
          'I wouldn’t set conditions. I’m afraid bringing up the cancellations would mean we stop meeting altogether',
        scoring: {
          BOR: 1,
          AVD: 2,
        },
      },
      {
        text: 'Снова предложу подстроиться под любое удобное для друга время',
        textEn: 'I’d again offer to fit in with whatever time works for my friend',
        scoring: {
          DEP: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1792,
    originalId: 'cmmy3n3ft003i6zjda1e2',
    newId: 'v4-cmmy3n3ft003i6zjda1e2',
    reason: 'Само переживание и ожидания от будущей встречи отделены от постановки границы и оценки объяснений.',
    scenario: 'Чего вы теперь ждёте от ваших встреч после третьей отмены подряд?',
    scenarioEn: 'What do you expect from getting together after the third cancellation in a row?',
    options: [
      {
        text: 'Думаю, что новые планы снова сорвутся. Внешне соглашусь, но внутри уже отстраняюсь',
        textEn: 'I expect new plans to fall through too. I’ll agree on the surface, but I’m already pulling away',
        scoring: {
          AVD: 1,
          PAG: 3,
        },
      },
      {
        text: 'Боюсь, что друг больше не хочет видеться, и буду ждать знака, что встреча ещё важна',
        textEn: 'I’m afraid my friend no longer wants to see me, and I’ll look for a sign it still matters to them',
        scoring: {
          BOR: 2,
          DEP: 1,
        },
      },
      {
        text: 'Мне кажется, я снова окажусь последним в списке. Почти не жду, что это изменится',
        textEn: 'I expect I’ll come last again. I have little hope that will change',
        scoring: {
          AVD: 2,
          DPR: 3,
        },
      },
      {
        text: 'Мои ожидания почти не изменились. Я не придаю этим встречам большого значения',
        textEn: 'My expectations have barely changed. I don’t attach much importance to these meetings',
        scoring: {
          SZD: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1485,
    originalId: 'cb0856525551b50a87bbea642',
    newId: 'v4-cb0856525551b50a87bbea642',
    reason: 'Последствия для рабочих отношений отделены от желания выйти на сцену.',
    scenario:
      'Что для вас было бы важнее всего в отношениях с коллегами, если бы вы выступили на рабочем конкурсе талантов?',
    scenarioEn:
      'What would matter most to you about your relationships with coworkers if you performed in a workplace talent show?',
    options: [
      {
        text: 'Чтобы коллеги ещё долго вспоминали моё выступление',
        textEn: 'That coworkers would keep talking about my performance afterward',
        scoring: {
          HIS: 3,
        },
      },
      {
        text: 'Чтобы неудачное выступление не стало поводом для насмешек',
        textEn: 'That a poor performance wouldn’t give people a reason to make fun of me',
        scoring: {
          AVD: 3,
        },
      },
      {
        text: 'Чтобы коллеги, выступающие вместе со мной, чувствовали мою поддержку',
        textEn: 'That the coworkers performing with me felt supported',
        scoring: {
          DEP: 3,
        },
      },
      {
        text: 'Чтобы конкурс не мешал договорённостям и срокам в нашей общей работе',
        textEn: 'That the contest didn’t interfere with commitments and deadlines in our regular work',
        scoring: {
          OBC: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1971,
    originalId: 'd2ab456ac3879dbe9a0ff5284',
    newId: 'v4-d2ab456ac3879dbe9a0ff5284',
    reason: 'К выгоде добавлена явная цена исправления — задержка при ограниченном времени.',
    scenario:
      'Как вы поступите, если в ресторане вам недосчитали заметную сумму, а исправление счёта займёт десять минут и вы спешите?',
    scenarioEn:
      'What would you do if a restaurant undercharged you by a noticeable amount, but fixing the bill would take ten minutes and you were in a hurry?',
    options: [
      {
        text: 'Останусь и скажу об ошибке: не хочу, чтобы сотруднику пришлось её покрывать',
        textEn: 'I’d stay and mention the error. I don’t want an employee to have to cover it',
        scoring: {
          HUM: 3,
          KAN: 2,
        },
      },
      {
        text: 'Останусь и попрошу исправить счёт: хочу заплатить ровно столько, сколько должен',
        textEn: 'I’d stay and ask for a correction. I want to pay exactly what I owe',
        scoring: {
          KAN: 3,
        },
      },
      {
        text: 'Расплачусь по этому счёту и уйду. Я спешу, а ошибка мне выгодна',
        textEn: 'I’d pay the bill as presented and leave. I’m in a hurry, and the error benefits me',
        scoring: {
          ANT: 2,
          MAC: 1,
        },
      },
      {
        text: 'Уйду, так и не решившись сказать, и позже буду себя за это упрекать',
        textEn: 'I’d leave without finding the nerve to speak up and reproach myself for it later',
        scoring: {
          AVD: 1,
          DPR: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1829,
    originalId: 'cmmy3n3kd004jk73klys4',
    newId: 'v4-cmmy3n3kd004jk73klys4',
    reason: 'Реакция на знак внимания от конкретного человека отделена от общего переживания хорошей новости.',
    scenario:
      'Как вы отреагируете, если знакомый вспомнит, что вам нравится, и без повода приготовит для вас небольшой сюрприз?',
    scenarioEn:
      'How would you react if someone you know remembered what you like and put together a small surprise just for you?',
    options: [
      {
        text: 'Мне станет неловко. Я не понимаю, почему человек стал ради меня стараться',
        textEn: 'I’d feel uncomfortable. I don’t understand why someone would go to that effort for me',
        scoring: {
          AVD: 2,
          DEP: 1,
          DPR: 3,
        },
      },
      {
        text: 'Обрадуюсь и расскажу другим, как здорово, что обо мне вспомнили',
        textEn: 'I’d be delighted and tell people how nice it was to be remembered',
        scoring: {
          HIS: 3,
        },
      },
      {
        text: 'Стану думать, не ждёт ли знакомый ответной услуги',
        textEn: 'I’d wonder whether they were expecting a favor in return',
        scoring: {
          PAR: 3,
        },
      },
      {
        text: 'Поблагодарю. Мне приятно, но я вряд ли буду долго об этом думать',
        textEn: 'I’d thank them. I’d appreciate it, but probably wouldn’t think about it for long',
        scoring: {
          SZD: 1,
          DPR: 2,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 469,
    originalId: 'cfc0d3f76cf1a70794ac7c58e',
    newId: 'v4-cfc0d3f76cf1a70794ac7c58e',
    reason: 'Вопрос об искренности разных объяснений отделён от переживания самой отмены.',
    scenario:
      'Как вы решите, доверять ли объяснениям друга, если три отмены подряд он объяснил тремя разными причинами?',
    scenarioEn:
      'How would you decide whether to trust a friend’s explanations for three straight cancellations when they gave a different reason each time?',
    options: [
      {
        text: 'Решу, что друг придумывает предлоги. Попрошу сказать настоящую причину',
        textEn: 'I’d assume they were making excuses and ask for the real reason',
        scoring: {
          PAR: 3,
        },
      },
      {
        text: 'Моё мнение будет меняться. Сначала верю, потом злюсь и перестаю верить',
        textEn: 'My view would keep changing. At first I believe them, then I get angry and stop believing them',
        scoring: {
          BOR: 3,
        },
      },
      {
        text: 'Не спрошу прямо: мне страшно услышать, что со мной просто не хотят встречаться',
        textEn: 'I wouldn’t ask directly. I’m afraid to hear they simply don’t want to see me',
        scoring: {
          AVD: 3,
        },
      },
      {
        text: 'Не буду выяснять. Какими бы ни были причины, мне проще найти другие планы',
        textEn: 'I wouldn’t look into it. Whatever the reasons, it’s easier to make other plans',
        scoring: {
          ANT: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1935,
    originalId: 'cmmy3n3t8007ha74ykb74',
    newId: 'v4-cmmy3n3t8007ha74ykb74',
    reason: 'Покупка с конкретной ценой и возможностью отказа отделена от использования подарка.',
    scenario:
      'Купите ли вы абонемент в спортзал за 3000 ₽ в месяц, если можете спокойно отказаться и ничем не обязаны продавцу?',
    scenarioEn:
      'Would you pay the equivalent of ₽3,000 a month for a gym membership if you were free to decline and owed the salesperson nothing?',
    options: [
      {
        text: 'Не куплю. Мне трудно представить, что занятия что-то улучшат',
        textEn: 'I wouldn’t buy it. It’s hard to imagine exercise improving anything',
        scoring: {
          SZD: 1,
          DPR: 3,
        },
      },
      {
        text: 'Куплю, если смогу заранее выбрать дни занятий и уложиться в свой бюджет',
        textEn: 'I’d buy it if I could choose workout days in advance and fit it into my budget',
        scoring: {
          OBC: 2,
        },
      },
      {
        text: 'Не куплю. Мне кажется, что я всё равно быстро брошу, как и раньше',
        textEn: 'I wouldn’t buy it. I think I’d stop going soon, like I have before',
        scoring: {
          AVD: 1,
          DPR: 2,
        },
      },
      {
        text: 'Не куплю. Мне подходят занятия, которыми я уже занимаюсь сам',
        textEn: 'I wouldn’t buy it. The activities I already do on my own suit me',
        scoring: {
          SZD: 2,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 870,
    originalId: 'c9e88525cd20efa6c333f326e',
    newId: 'v4-c9e88525cd20efa6c333f326e',
    reason: 'Переживание одиночества в середине рабочего дня отделено от выбора формата работы.',
    scenario: 'Как вы отреагируете, если к середине рабочего дня дома поймёте, что ни с кем не разговаривали с утра?',
    scenarioEn:
      'How would you react if, halfway through a workday at home, you realized you hadn’t spoken to anyone since morning?',
    options: [
      {
        text: 'Порадуюсь спокойствию и продолжу работать один',
        textEn: 'I’d enjoy the quiet and keep working on my own',
        scoring: {
          SZD: 3,
        },
      },
      {
        text: 'Начну тревожиться, что команда обо мне забывает, и попрошу коллегу созвониться',
        textEn: 'I’d start worrying the team was forgetting me and ask a coworker for a call',
        scoring: {
          AVD: 1,
          DEP: 3,
        },
      },
      {
        text: 'Не стану ничего специально менять. Мне нравится, что я сам решаю, когда с кем говорить',
        textEn: 'I wouldn’t change anything on purpose. I like deciding for myself when to talk to people',
        scoring: {
          ANT: 3,
        },
      },
      {
        text: 'Организую общий созвон: мне не хватает возможности показать, что я сделал',
        textEn: 'I’d set up a group call. I miss having an audience for what I’ve done',
        scoring: {
          HIS: 2,
          NAR: 2,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1811,
    originalId: 'cmmy3n3id00411n5k1jbj',
    newId: 'v4-cmmy3n3id00411n5k1jbj',
    reason: 'Первый рабочий шаг отделён от самооценки состояния при пробуждении.',
    scenario:
      'Как вы обычно начинаете работу, когда будильник прозвонил и до начала буднего рабочего дня осталось полчаса?',
    scenarioEn:
      'How do you usually get started when your alarm has gone off and your weekday work starts in half an hour?',
    options: [
      {
        text: 'Подолгу лежу без дела. Мысль о начале работы кажется бессмысленной',
        textEn: 'I lie there for a long time. The thought of starting work feels pointless',
        scoring: {
          SZD: 1,
          DPR: 3,
        },
      },
      {
        text: 'Сверяю список и выбираю первое дело, чтобы начать в срок',
        textEn: 'I check my list and pick the first task so I can start on time',
        scoring: {
          OBC: 3,
        },
      },
      {
        text: 'Намеренно тяну время, хотя понимаю, что начну позже, чем от меня ждут',
        textEn: 'I deliberately stall, knowing I’ll start later than expected',
        scoring: {
          ANT: 1,
          PAG: 2,
          DPR: 1,
        },
      },
      {
        text: 'Сразу включаюсь в первое дело: интересно, что сегодня из него получится',
        textEn: 'I jump into the first task. I’m curious to see what comes of it today',
        scoring: {
          HIS: 1,
          BAR: 1,
        },
      },
    ],
  },
]

export const secondPairDecisions = [
  [734, 1261],
  [94, 221],
  [1397, 1792],
  [91, 1485],
  [1366, 1971],
  [1817, 1829],
  [469, 1792],
  [293, 1935],
  [739, 870],
  [1811, 1816],
] as const
