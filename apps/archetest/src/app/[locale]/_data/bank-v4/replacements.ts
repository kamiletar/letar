import type { BankChange } from './changes'

/** Редакции аудита B. Изменение наблюдаемого поведения требует нового ID. */
export const auditReplacements: readonly BankChange[] = [
  {
    kind: 'replacement',
    originalNumber: 1261,
    originalId: 'c667574446a954654531a55ea',
    newId: 'v4-c667574446a954654531a55ea',
    reason:
      'Спокойное созерцание дождя отделяет способ переживать паузу от интереса к астрономии. Присутствие другого может быть вопросом доступности, а фото можно снимать просто на память.',
    scenario: 'Что вам ближе, когда вы на несколько минут останавливаетесь у окна и смотрите на дождь?',
    scenarioEn: 'What feels most like you when you pause by a window for a few minutes to watch the rain?',
    options: [
      {
        text: 'Вижу в этом что-то символическое и погружаюсь в эти ассоциации',
        textEn: 'I see something symbolic in it and get absorbed in those associations',
        scoring: {
          SZT: 3,
        },
      },
      {
        text: 'Наслаждаюсь тишиной. Хочу сохранить эту минуту для себя',
        textEn: 'I enjoy the quiet. I want to keep this moment to myself',
        scoring: {
          SZD: 3,
        },
      },
      {
        text: 'Зову близкого человека: вместе мне уютнее в этот момент',
        textEn: 'I call someone close to me. It feels more comforting to share the moment',
        scoring: {
          DEP: 3,
        },
      },
      {
        text: 'Снимаю короткое видео и делюсь им: хочется увидеть реакцию других',
        textEn: 'I record a short video and share it. I want to see how others react',
        scoring: {
          HIS: 3,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1765,
    originalId: 'cmmy3n3cr002rwxab50tp',
    newId: 'v4-cmmy3n3cr002rwxab50tp',
    reason:
      'Первое действие после оценки жизни отделяет поведенческую реакцию от общего самоописания. Планирование может быть обычной привычкой, а пауза наедине — способом отдохнуть.',
    scenario:
      'Что вы сделали первым делом после того, как задумались о том, как сейчас складывается ваша жизнь?\n\nВспомните последний такой случай.',
    scenarioEn:
      'What did you do first after reflecting on how your life is going?\n\nThink of the last time this happened.',
    options: [
      {
        text: 'Бросился к переменам, но вскоре отложил всё: воодушевление сменилось унынием',
        textEn: 'I rushed to make changes, then dropped them when my excitement turned to discouragement',
        scoring: {
          BAR: 3,
          BOR: 1,
        },
      },
      {
        text: 'Записал конкретные шаги, чтобы понимать, что и когда буду менять',
        textEn: 'I wrote down specific steps so I would know what to change and when',
        scoring: {
          OBC: 3,
        },
      },
      {
        text: 'Выбрал занятие в одиночестве: мне легче без разговоров, особенно когда ждут объяснений',
        textEn:
          'I chose something to do alone. It’s easier without conversation, especially when people expect an explanation',
        scoring: {
          SZD: 3,
          AVD: 1,
        },
      },
      {
        text: 'Рассказал о недавнем успехе: хотелось, чтобы другие заметили, чего я добился',
        textEn: 'I talked about a recent success because I wanted people to notice what I’d achieved',
        scoring: {
          NAR: 3,
          HIS: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1861,
    originalId: 'cmmy3n3ni005f3zvjissc',
    newId: 'v4-cmmy3n3ni005f3zvjissc',
    reason:
      'Воспоминание о конкретном дне отделяет ситуативную оценку от общего мнения о жизни. Усталость, несправедливое обращение или объективный успех тоже могут влиять на ответ.',
    scenario:
      'Что вам сильнее всего запомнилось о последнем дне, когда вам предстояло сделать важное для вас дело?\n\nВспомните случай за последние две недели.',
    scenarioEn:
      'What stands out most about the last day you had something important to get done?\n\nThink of an occasion within the past two weeks.',
    options: [
      {
        text: 'Ощущение, что всё снова пойдёт плохо. Начать было трудно, и я избегал разговоров об этом деле',
        textEn: 'The feeling that things would go badly again. It was hard to start, and I avoided talking about it',
        scoring: {
          DPR: 3,
          AVD: 1,
        },
      },
      {
        text: 'Момент, когда мой результат показал, что я справился лучше остальных',
        textEn: 'The moment my result showed that I had done better than everyone else',
        scoring: {
          NAR: 3,
        },
      },
      {
        text: 'То, как мне удалось разложить сложное дело на понятные шаги и выполнить их по порядку',
        textEn: 'How I broke a difficult task into clear steps and followed them in order',
        scoring: {
          OBC: 3,
        },
      },
      {
        text: 'Обида. Мне казалось, что мне намеренно мешают, и я делал только то, о чём меня прямо просили',
        textEn:
          'Resentment. I felt that people were deliberately getting in my way, so I did only what they explicitly asked for',
        scoring: {
          PAR: 2,
          PAG: 2,
          DPR: 1,
        },
      },
    ],
  },
  {
    kind: 'replacement',
    originalNumber: 1943,
    originalId: 'cmmy3n3tv007pderkb4ow',
    newId: 'v4-cmmy3n3tv007pderkb4ow',
    reason:
      'Поведение в свободный вечер отделяет поиск уединения и переживание упадка от любимого времени суток. Нагрузка, усталость или совместные планы могут ограничить выбор.',
    scenario: 'Чем вы занялись, когда вечером неожиданно освободился час?\n\nВспомните последний такой будний вечер.',
    scenarioEn:
      'What did you do when you unexpectedly had a free hour in the evening?\n\nThink of the last time this happened on a weekday.',
    options: [
      {
        text: 'Дождался, пока все разойдутся, но так и не занялся ничем приятным: не было сил',
        textEn: 'I waited until everyone had gone, but I still had no energy for anything I usually enjoy',
        scoring: {
          DPR: 3,
          SZD: 1,
          AVD: 1,
        },
      },
      {
        text: 'Предложил кому-нибудь сделать что-нибудь весёлое: свободный час меня взбодрил',
        textEn: 'I invited someone to do something fun. The unexpected free time lifted my spirits',
        scoring: {
          HIS: 1,
        },
      },
      {
        text: 'Без особых планов продолжил заниматься своим делом. Не хотелось превращать этот час в событие',
        textEn: 'I simply kept doing my own thing. I didn’t feel like making an occasion of the free hour',
        scoring: {
          SZD: 2,
        },
      },
      {
        text: 'Выбрал тихое занятие в одиночестве, чтобы наконец побыть без разговоров',
        textEn: 'I chose a quiet activity on my own so I could finally have a break from conversation',
        scoring: {
          SZD: 2,
          DPR: 1,
        },
      },
    ],
  },
]
