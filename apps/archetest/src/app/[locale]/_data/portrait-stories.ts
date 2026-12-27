import type { PersonalityTypeCode } from './personality-types'

export interface PortraitStory {
  heard: [string, string]
  support: string
  facets: [strength: string, rest: string, strain: string, defence: string, growth: string, connection: string]
  scenes: [string, string, string]
  views: [first: [string, string], second: [string, string]]
  accept: string
  watch: string
}

// Вымышленные сцены. Реплики становятся личным выбором только после действия читателя.
const stories: Partial<Record<PersonalityTypeCode, Record<'ru' | 'en', PortraitStory>>> = {
  SZD: {
    ru: {
      heard: [
        'Ты всё время где-то далеко.',
        'Неужели тебе никто не нужен?',
      ],
      support:
        'Если вы слышали такое, возможно, вам знакомо чувство, что свою привязанность приходится доказывать. Можно скучать по человеку и всё же хотеть провести вечер в одиночестве. Ваша потребность в тишине заслуживает места в отношениях.',
      facets: [
        'Мне удаётся долго работать над одной мыслью.',
        'Я отдыхаю, когда часть дня принадлежит только мне.',
        'Я устаю от необходимости быть на связи весь день.',
        'Когда слов слишком много, я ухожу в себя.',
        'Хочу научиться говорить, когда вернусь к разговору.',
        'Мне хорошо рядом с тем, с кем можно помолчать.',
      ],
      scenes: [
        'Всю неделю жду встречи. Приходит сообщение «Может, сегодня?» Смотрю на книгу и на два свободных часа до сна. Как объяснить, что я по тебе скучаю и всё-таки хочу этот вечер себе?',
        'На планёрке все успели высказаться. По пути к лифту я вдруг понимаю, как соединить две идеи. Открываю общий чат, пока мысль ещё свежа.',
        'Мы поссорились. Уже полчаса я мою две чашки и подбираю первые слова. Слышу, как в комнате выключили свет. Мне бы успеть сказать хотя бы «Я здесь».',
      ],
      views: [
        [
          'Тебе всё равно',
          'Я всё ещё подбираю слова и могу вернуться к разговору позже.',
        ],
        [
          'Тебе скучно со мной',
          'Для меня читать рядом с тобой — тоже способ побыть вместе.',
        ],
      ],
      accept: 'Небольшой круг близких, редкие сообщения и увлечение, о котором приятно думать часами.',
      watch:
        'Вы хотите кому-то позвонить, но неделями остаётесь в одиночестве, которое уже тяготит. Можно начать с короткого приглашения на прогулку.',
    },
    en: {
      heard: [
        'You always seem miles away.',
        'Don’t you need anyone?',
      ],
      support:
        'If you have heard this, you may know the feeling of having to prove that you care. You can miss someone and still want an evening alone. Your need for quiet deserves a place in your relationships.',
      facets: [
        'I can stay with one idea for a long time.',
        'I recharge when I have part of the day to myself.',
        'Being available all day wears me out.',
        'When words get overwhelming, I retreat into my thoughts.',
        'I want to let people know when I can talk again.',
        'I enjoy being with someone I can be quiet with.',
      ],
      scenes: [
        'All week I look forward to seeing you. Then you text “Tonight?” I look at my book and the two hours before bed. How do I tell you I miss you and still want tonight to myself?',
        'Everyone has spoken by the end of the meeting. On the way to the lift I suddenly see how two ideas fit. I open our team chat while the thought is fresh.',
        'We had an argument. I’ve been washing the same two cups for half an hour, trying to find my first words. I hear the light switch click in the next room. I want to say at least “I’m here.”',
      ],
      views: [
        [
          'You don’t care',
          'I’m still finding the words and can come back to this later.',
        ],
        [
          'You’re bored with me',
          'Reading beside you is one way I enjoy spending time together.',
        ],
      ],
      accept: 'A small circle of friends, messages spaced well apart and a hobby you can think about for hours.',
      watch:
        'You want to call someone, yet weeks go by in solitude that feels painful. A short invitation to take a walk could be a start.',
    },
  },
  PAR: {
    ru: {
      heard: [
        'Опять ищешь подвох?',
        'Сколько можно переспрашивать?',
      ],
      support:
        'После таких слов бывает неловко уточнить даже важную деталь. Вы вправе узнавать, кому будет доступно ваше письмо, и давать людям время заслужить доверие. О своих сомнениях можно говорить, оставляя место ответу.',
      facets: [
        'Я замечаю, когда меняются условия.',
        'Я успокаиваюсь, когда понятно, о чём мы договорились.',
        'Меня утомляют решения, принятые за моей спиной.',
        'В сомнениях я могу придержать важную для меня новость.',
        'Хочу проверять догадку, прежде чем делать вывод.',
        'Для меня важно, чтобы о смене планов говорили прямо.',
      ],
      scenes: [
        'За столом вдруг стало тихо, когда я вошёл. Уже перебираю в голове вчерашний разговор. И тут замечаю на краю стола знакомую подарочную бумагу. У меня скоро день рождения.',
        'Коллега просит прислать черновик. Палец зависает над кнопкой. Мне легче отправить, когда я знаю, кто ещё его увидит.',
        'Друг пересказывает чужую тайну. Я закрываю заметку с тем, о чём собирался попросить совета. Сначала хочу договориться, что останется между нами.',
      ],
      views: [
        [
          'Ты меня проверяешь',
          'Мне важно понимать, кто увидит то, чем я делюсь.',
        ],
        [
          'Ты уже всё решил за меня',
          'У меня появилась догадка. Хочу услышать, как это было для тебя.',
        ],
      ],
      accept: 'Избирательность в доверии, право на приватность и привычку перечитывать договорённости.',
      watch:
        'Даже после ясных ответов проверки лишают вас сна или превращаются в попытки контролировать чужую переписку. Стоит остановиться и обсудить, как уважать границы обоих.',
    },
    en: {
      heard: [
        'Looking for a catch again?',
        'Why do you keep asking?',
      ],
      support:
        'Comments like these can make even an important question feel embarrassing. You can ask who will see your message and let trust grow over time. You can voice a doubt and leave room for an answer.',
      facets: [
        'I notice when terms change.',
        'Knowing what we agreed on helps me settle.',
        'Decisions made behind my back wear me out.',
        'When unsure I may keep important news to myself.',
        'I want to check a hunch before drawing conclusions.',
        'I appreciate hearing directly about changes in plans.',
      ],
      scenes: [
        'The table goes quiet as I walk in. I’m already replaying yesterday’s conversation. Then I spot familiar wrapping paper at the edge of the table. My birthday is coming up.',
        'A colleague asks for my draft. My finger hovers over Send. It’s easier to send it once I know who else will see it.',
        'A friend tells me someone else’s secret. I close the note with the question I wanted to ask. First I want us to agree on what stays between us.',
      ],
      views: [
        [
          'You’re testing me',
          'It matters to me to know who will see what I share.',
        ],
        [
          'You’ve made up my mind for me',
          'I have a hunch. I’d like to hear how it felt to you.',
        ],
      ],
      accept: 'Taking time to trust, keeping parts of life private and reading agreements twice.',
      watch:
        'Even after clear answers you lose sleep checking details or feel drawn to monitor someone’s messages. Pause to discuss how to respect each other’s boundaries.',
    },
  },
  SZT: {
    ru: {
      heard: [
        'Как ты вообще это связал?',
        'А можно сказать по-человечески?',
      ],
      support:
        'Когда мысль приходит целой картинкой, трудно сразу показать другим все переходы. У вас есть право на свой язык и темп. Иногда простая зарисовка даёт собеседнику точку входа.',
      facets: [
        'Я нахожу неожиданные связи между идеями.',
        'Мне помогает рисовать или записывать впечатления.',
        'Мне трудно объяснять новую мысль на ходу.',
        'Когда меня не понимают, я могу перестать делиться идеями.',
        'Хочу отделять то, что вижу, от своей догадки.',
        'Мне дорога возможность договорить, даже если мысль пока странная.',
      ],
      scenes: [
        'На кухне пахнет мандаринами. Я вдруг понимаю, какого цвета должна быть обложка нашей книги. Пытаюсь объяснить это словами, а потом просто приношу кожуру.',
        'Второй раз за день слышу одну мелодию. Кажется, будто она о нашей встрече. Записываю, что она значит для меня, и спрашиваю, что услышал ты.',
        'Меня спрашивают, как прошла встреча. «Как в вагоне перед отправлением». Вижу растерянность и добавляю, что все торопились, а куда едем, так и не решили.',
      ],
      views: [
        [
          'Ты сменил тему',
          'Я вижу связь. Дай мне минуту подобрать пример.',
        ],
        [
          'Ты ждёшь, что я догадаюсь',
          'Мне легче начать с образа. Спроси меня, что именно я имею в виду.',
        ],
      ],
      accept: 'Необычные сравнения, личные ритуалы творчества и интерес к редким темам.',
      watch:
        'Если впечатления пугают или всё труднее сверять происходящее с другими, стоит поговорить с человеком, которому доверяете, и обратиться за профессиональной поддержкой.',
    },
    en: {
      heard: [
        'How did you connect those two things?',
        'Can you say that in plain English?',
      ],
      support:
        'When a thought arrives as a picture, showing how you got there can take time. You can have your own language and pace. A quick sketch can give someone else a way in.',
      facets: [
        'I find unexpected connections between ideas.',
        'Drawing or writing impressions helps me unwind.',
        'Explaining a new idea on the spot is hard for me.',
        'When I feel misunderstood I may stop sharing ideas.',
        'I want to separate what I see from what I infer.',
        'I value a chance to finish a thought that sounds unusual at first.',
      ],
      scenes: [
        'The kitchen smells of tangerines. Suddenly I know the colour our book cover needs. I try to explain it, then bring in a piece of peel.',
        'I hear the same tune twice in one day. It feels like it’s about our meeting. I write down what it means to me and ask what you heard.',
        'Someone asks how the meeting went. “Like a train about to leave.” I see their puzzled face and add that everyone was rushing and we never chose a destination.',
      ],
      views: [
        [
          'You changed the subject',
          'I see a connection. Give me a minute to find an example.',
        ],
        [
          'You expect me to guess',
          'I find it easiest to start with an image. Ask me what I mean.',
        ],
      ],
      accept: 'Unusual comparisons, creative rituals and an interest in obscure topics.',
      watch:
        'If impressions become frightening or it gets harder to check what is happening with others, consider talking to someone you trust and seeking professional support.',
    },
  },
  ANT: {
    ru: {
      heard: [
        'Почему тебе всегда нужно по-своему?',
        'Ты вообще слышишь слово «нельзя»?',
      ],
      support:
        'Вопрос «зачем так устроено?» заслуживает ответа. Можно спорить с порядком вещей и предлагать другой путь. Если решение касается других, у них тоже остаётся право отказаться.',
      facets: [
        'Я замечаю, что привычный способ перестал работать.',
        'Мне придаёт сил свобода выбирать маршрут.',
        'Меня выматывают запреты без объяснений.',
        'Под давлением мне хочется сразу сделать наоборот.',
        'Хочу замечать, кому достанутся последствия моего решения.',
        'Мне проще договориться, когда мы оба можем сказать «нет».',
      ],
      scenes: [
        'В поездке вижу тропу короче. Уже делаю шаг в сторону и слышу за спиной стук трости. Спрашиваю, подходит ли всем спуск по камням.',
        'Мы полдня переносим цифры из одной таблицы в другую. Мне хочется просто перестать. Делаю копию и показываю, как можно обойтись одним файлом.',
        'Мне говорят «Будь дома к восьми». Уже хочется задержаться назло. Спрашиваю, что случится в восемь. Оказывается, привезут наш диван.',
      ],
      views: [
        [
          'Ты хочешь поссориться',
          'Мне важно понять смысл правила, чтобы решить, готов ли я его принять.',
        ],
        [
          'Ты решил за всех',
          'У меня есть другой вариант. Давай проверим, подходит ли он тебе.',
        ],
      ],
      accept: 'Желание пробовать новое, обсуждать правила и выбирать собственный путь.',
      watch:
        'Свобода одного оборачивается чужими потерями или нарушенным согласием. Остановитесь, выслушайте человека и обсудите, как исправить последствия.',
    },
    en: {
      heard: [
        'Why must it always be your way?',
        'Do you ever hear the word “no”?',
      ],
      support:
        '“Why do we do it this way?” deserves an answer. You can challenge a routine and suggest a different route. When a choice affects others, they also have the right to decline.',
      facets: [
        'I notice when the usual method has stopped working.',
        'Having a choice of routes gives me energy.',
        'Unexplained restrictions wear me down.',
        'Under pressure I feel like doing the opposite.',
        'I want to notice who will bear the cost of my choices.',
        'It’s easier to agree when we can both say no.',
      ],
      scenes: [
        'On a hike I spot a shortcut. I take a step, then hear the tap of a cane behind me. I ask if the rocky descent works for everyone.',
        'We spend half a day moving numbers between spreadsheets. I want to stop right there. I make a copy to show how one file might work.',
        '“Be home by eight.” I already want to stay out late. I ask what happens at eight. Turns out our sofa is arriving.',
      ],
      views: [
        [
          'You want a fight',
          'Understanding the reason for a rule helps me decide whether to accept it.',
        ],
        [
          'You decided for everyone',
          'I have another idea. Let’s check if it works for you.',
        ],
      ],
      accept: 'Curiosity, questioning rules and choosing your own path.',
      watch:
        'One person’s freedom costs someone else something or ignores their consent. Stop, listen and discuss how to repair the harm.',
    },
  },
  BOR: {
    ru: {
      heard: [
        'Да что опять случилось?',
        'С тобой всё так остро.',
      ],
      support:
        'Возможно, вы уже сами устали от силы переживаний. Важная встреча может много для вас значить. Можно признать, как сильно задела её отмена, и дать себе время выбрать ответ.',
      facets: [
        'Я могу быстро заметить перемену в настроении беседы.',
        'Мне помогает знать, когда мы снова увидимся.',
        'Меня утомляет неопределённость после ссоры.',
        'Мне хочется немедленно выяснить, всё ли между нами в порядке.',
        'Хочу дать себе паузу перед важным сообщением.',
        'Мне важна возможность помириться после трудного разговора.',
      ],
      scenes: [
        'Встреча отменяется. Я уже набираю «Тогда вообще забудем». Оставляю телефон на кухне. Пока закипает чай, понимаю, как сильно мне хотелось именно сегодня тебя увидеть.',
        'После выступления ловлю взгляд подруги. Она поднимает большой палец, и у меня наконец расправляются плечи. Вечером рассказываю ей про эту секунду.',
        'На моё длинное письмо пришло «ок». Перечитываю два знака с десятком разных интонаций. Хочу услышать твой голос.',
      ],
      views: [
        [
          'Ты требуешь ответа сию минуту',
          'Мне тревожно ждать. Если можешь, скажи, когда будет время поговорить.',
        ],
        [
          'Ты хочешь всё закончить',
          'Сейчас мне очень больно. Я хочу передохнуть и обсудить это позже.',
        ],
      ],
      accept: 'Радость от встречи, слёзы после расставания и желание услышать тёплые слова.',
      watch:
        'Если в разгар ссор вы регулярно пугаете друг друга или потом жалеете о резких поступках, стоит искать поддержку и заранее договариваться о безопасной паузе.',
    },
    en: {
      heard: [
        'What happened this time?',
        'Everything is so intense with you.',
      ],
      support:
        'You may already feel worn out by the strength of your feelings. A meeting can matter deeply. You can acknowledge how much the cancellation hurt and give yourself time to choose a response.',
      facets: [
        'I can pick up a shift in the mood of a conversation.',
        'Knowing when we’ll meet again helps me settle.',
        'Uncertainty after an argument drains me.',
        'I want to find out right away if we’re still okay.',
        'I want to pause before sending an important message.',
        'I value a chance to reconnect after a hard conversation.',
      ],
      scenes: [
        'Our plans fall through. I type “Then forget the whole thing.” I leave my phone in the kitchen. As the kettle boils I realise just how much I wanted to see you today.',
        'After my talk I catch my friend’s eye. She gives me a thumbs up and my shoulders finally relax. That evening I tell her about that second.',
        'My long message gets an “ok”. I read those two letters in a dozen different tones. I want to hear your voice.',
      ],
      views: [
        [
          'You need an answer this minute',
          'Waiting makes me anxious. If you can, tell me when you’ll have time to talk.',
        ],
        [
          'You want to end things',
          'I’m hurting right now. I want to take a breather and talk later.',
        ],
      ],
      accept: 'Delight at a reunion, tears at a goodbye and wanting to hear a kind word.',
      watch:
        'If arguments regularly leave either of you frightened or regretting impulsive actions, seek support and agree on a safe pause in advance.',
    },
  },
  HIS: {
    ru: {
      heard: [
        'Опять целое представление!',
        'Без зрителей никак?',
      ],
      support:
        'Желание видеть отклик на лице слушателя понятно. Ваш смех, жесты и увлечённость могут быть искренними даже тогда, когда вам нравится внимание. У тихого собеседника тоже может быть своя история.',
      facets: [
        'Я умею оживить рассказ одной деталью.',
        'Меня заряжает живой отклик.',
        'Я устаю говорить в тишину.',
        'Когда реакции нет, я могу начать говорить громче.',
        'Хочу оставлять паузы для чужих историй.',
        'Мне приятно, когда собеседник делится впечатлением.',
      ],
      scenes: [
        'Рассказываю, как мы опоздали на поезд. Уже стою посреди кухни с кастрюлей вместо чемодана. Ты смеёшься, и я вспоминаю ещё одну деталь.',
        'Провожу занятие с выключенными камерами. Через пять минут уже сомневаюсь, есть ли там люди. Одно «ага» в чате возвращает мне голос.',
        'Мы провожаем друга. Я весь вечер шучу. А у двери вдруг хочется сказать ему совсем тихо, как мне будет его не хватать.',
      ],
      views: [
        [
          'Ты всё преувеличиваешь',
          'Я говорю с чувством, потому что мне это важно.',
        ],
        [
          'Ты хочешь говорить только о себе',
          'Я увлекаюсь рассказом. Мне хочется услышать и твою историю.',
        ],
      ],
      accept: 'Яркую манеру рассказывать, любовь к красивым вещам и удовольствие от внимания.',
      watch:
        'Если за шутками раз за разом теряется просьба или близким трудно вставить слово, попробуйте передать им ход и выслушать ответ до конца.',
    },
    en: {
      heard: [
        'What a performance!',
        'Do you always need an audience?',
      ],
      support:
        'Wanting to see a listener respond makes sense. Your laughter, gestures and enthusiasm can be genuine even when you enjoy attention. A quiet listener may have a story too.',
      facets: [
        'I can bring a story to life with one detail.',
        'A lively response energises me.',
        'Talking into silence wears me out.',
        'When I get no response I may start speaking louder.',
        'I want to leave pauses for other people’s stories.',
        'I enjoy hearing what stood out to you.',
      ],
      scenes: [
        'I’m telling you how we missed the train. I’m in the middle of the kitchen with a saucepan for a suitcase. You laugh and I remember one more detail.',
        'I’m teaching with everyone’s camera off. Five minutes in, I wonder if anyone is there. One “aha” in the chat brings back my voice.',
        'We’re seeing a friend off. I’ve been making jokes all night. At the door I want to tell him very quietly how much I’ll miss him.',
      ],
      views: [
        [
          'You exaggerate everything',
          'I speak with feeling because this matters to me.',
        ],
        [
          'You only want to talk about yourself',
          'I get carried away telling stories. I’d love to hear yours too.',
        ],
      ],
      accept: 'Expressive storytelling, a love of beautiful things and enjoying attention.',
      watch:
        'If jokes keep burying a request or people can barely get a word in, try handing over the floor and hearing them out.',
    },
  },
  NAR: {
    ru: {
      heard: [
        'Тебе обязательно быть лучшим?',
        'Опять ждёшь похвалы?',
      ],
      support:
        'Можно гордиться сделанным и хотеть, чтобы ваш вклад назвали вслух. Даже любимое дело иногда хочется отложить после резкого отзыва. В общей победе может хватить места каждому.',
      facets: [
        'Я умею ставить перед собой смелые цели.',
        'Я оживаю, когда виден результат моих усилий.',
        'Я устаю постоянно доказывать свою ценность.',
        'После замечания я могу сразу начать перечислять свои заслуги.',
        'Хочу слышать конкретный отзыв без спора о том, чего я стою.',
        'Мне дороги точные слова о том, за что меня ценят.',
      ],
      scenes: [
        'Команду поздравляют с запуском. Я счастлив за всех и всё же жду, прозвучит ли моё имя. Два месяца я по вечерам собирал этот прототип.',
        'В отзыве десять тёплых строк и одна поправка. Ужин остывает, а я всё ещё сочиняю ответ на эту строчку. Наутро хочу перечитать остальные десять.',
        'Подруга получила премию, о которой я мечтаю. Мне и радостно за неё, и немного завидно. Покупаю цветы. О своей мечте я расскажу завтра.',
      ],
      views: [
        [
          'Ты обесцениваешь нашу работу',
          'Я рад нашему результату и хочу, чтобы мой вклад тоже заметили.',
        ],
        [
          'Ты отвергаешь замечание',
          'Мне нужно время переварить отзыв. Покажи, пожалуйста, конкретное место.',
        ],
      ],
      accept: 'Амбиции, гордость за мастерство и желание получить заслуженное признание.',
      watch:
        'Если ради своего места приходится унижать других или одна ошибка надолго лишает вас самоуважения, стоит обсудить это с тем, кто способен дать бережную и честную обратную связь.',
    },
    en: {
      heard: [
        'Do you always have to be the best?',
        'Fishing for praise again?',
      ],
      support:
        'You can feel proud of your work and want your contribution named out loud. A harsh review can make you put down even a favourite project. A shared success can hold room for everyone.',
      facets: [
        'I can set ambitious goals.',
        'Seeing my efforts pay off energises me.',
        'Constantly proving my worth wears me down.',
        'After criticism I may start listing my achievements.',
        'I want to hear specific feedback without debating my worth.',
        'I value hearing exactly what you appreciate about me.',
      ],
      scenes: [
        'The team gets congratulations on the launch. I’m happy for everyone and still waiting to hear my name. I spent two months of evenings building that prototype.',
        'Ten warm lines and one correction. Dinner gets cold while I draft my answer to that one line. Tomorrow I want to reread the other ten.',
        'My friend wins the prize I dream of. I’m happy for her and a little envious. I buy flowers. I’ll talk about my dream tomorrow.',
      ],
      views: [
        [
          'You dismiss our work',
          'I’m glad we did this together and I’d like my part to be noticed too.',
        ],
        [
          'You reject the feedback',
          'I need time to take that in. Please show me the specific part you mean.',
        ],
      ],
      accept: 'Ambition, pride in a skill and wanting credit for your work.',
      watch:
        'If keeping your place involves putting others down or a mistake erodes your self-respect for a long time, consider talking with someone who can give kind, honest feedback.',
    },
  },
  AVD: {
    ru: {
      heard: [
        'Почему опять отказался?',
        'Да кто там на тебя смотрит?',
      ],
      support:
        'Иногда приглашение очень радует, а мысль о первых пяти минутах среди незнакомых людей пугает. Оба чувства могут быть настоящими. Можно выбрать встречу поменьше или попросить, чтобы вас встретили у входа.',
      facets: [
        'Я умею замечать, когда кто-то остаётся в стороне.',
        'Мне легче начинать вдвоём со знакомым человеком.',
        'Я устаю заранее прокручивать возможные ошибки.',
        'Я могу отказаться ещё до того, как пойму, чего хочу.',
        'Хочу пробовать новое небольшими шагами.',
        'Мне легче принять приглашение, когда можно уйти пораньше.',
      ],
      scenes: [
        'Очень хочется, чтобы меня позвали. Вот приглашение, и я уже ищу повод отказаться. Вечером листаю фотографии и жалею, что меня там нет.',
        'В рабочем чате спрашивают, кто возьмётся за проект. Пишу «Я», стираю. Пока подбираю убедительное объяснение, место занимает коллега.',
        'Я уже у двери мастерской. Внутри все смеются. Пишу подруге «Выйдешь за мной?» Через минуту мы заходим вместе.',
      ],
      views: [
        [
          'Тебе с нами неинтересно',
          'Мне хочется прийти. Помоги мне освоиться в первые минуты.',
        ],
        [
          'У тебя нет идей',
          'Я волнуюсь, когда говорю при всех. Можно пришлю свою идею отдельно?',
        ],
      ],
      accept: 'Постепенное сближение, любовь к небольшим компаниям и право не выступать перед всеми.',
      watch:
        'Если страх оценки снова и снова мешает увидеть дорогих людей или взяться за желанное дело, выберите небольшой шаг с поддержкой.',
    },
    en: {
      heard: [
        'Why turn it down again?',
        'Who’s even looking at you?',
      ],
      support:
        'An invitation can delight you while the first five minutes among strangers feel daunting. Both feelings can be real. You can choose a smaller gathering or ask someone to meet you at the door.',
      facets: [
        'I can notice when someone is left out.',
        'Starting with one familiar person helps me settle.',
        'Rehearsing possible mistakes wears me out.',
        'I may decline before I know what I want.',
        'I want to try new things in small steps.',
        'It’s easier to accept an invitation if I can leave early.',
      ],
      scenes: [
        'I really want to be invited. The invitation arrives and I’m already looking for an excuse. That evening I scroll through photos wishing I were there.',
        'Someone asks who wants the project. I type “Me” and delete it. While I look for a convincing reason, a colleague takes the spot.',
        'I’m at the studio door. Everyone inside is laughing. I text a friend “Can you come out and meet me?” A minute later we walk in together.',
      ],
      views: [
        [
          'You don’t enjoy our company',
          'I’d like to come. Help me settle in for the first few minutes.',
        ],
        [
          'You have no ideas',
          'Speaking in front of everyone makes me nervous. Can I send my idea separately?',
        ],
      ],
      accept: 'Taking time to get close, preferring small groups and choosing to sit out a public performance.',
      watch:
        'If fear of judgement repeatedly keeps you from people or work you care about, choose one small step with support.',
    },
  },
  DEP: {
    ru: {
      heard: [
        'Без меня совсем никак?',
        'Реши уже хоть что-нибудь сам.',
      ],
      support:
        'Разговор с близким может помогать услышать собственные мысли. Хотеть поддержки естественно. У вас остаётся право выбрать по-своему, даже если вы сами попросили совета.',
      facets: [
        'Я умею искать решение вместе с другим человеком.',
        'Мне помогает знакомый голос после трудного дня.',
        'Я устаю угадывать, чего от меня ждут.',
        'Бывает, я соглашаюсь, чтобы сохранить тепло между нами.',
        'Хочу сначала назвать своё желание.',
        'Мне важно, чтобы мы могли оставаться близкими и при разногласиях.',
      ],
      scenes: [
        'В кафе мне хочется супа. Ты предлагаешь разделить пиццу, и я уже киваю. Официант ещё рядом. В этот раз я успеваю заказать и суп.',
        'Я точно знаю, какую квартиру выбрать. Набираю мамин номер и вдруг понимаю, что хочу просто разделить с ней радость. С этого и начинаю.',
        'Два предложения о работе лежат на столе. Я прошу друга посидеть рядом, пока пишу ответ. Мне хватает звука его клавиатуры.',
      ],
      views: [
        [
          'Ты хочешь, чтобы я всё решил',
          'Побудь со мной, пока я выбираю. Решение я приму сам.',
        ],
        [
          'Тебе всё подходит',
          'Иногда я отвечаю слишком быстро. Дай мне немного времени подумать.',
        ],
      ],
      accept: 'Привязанность, радость от совместных дел и привычку обращаться за советом.',
      watch:
        'Когда из страха потерять отношения приходится терпеть унижение или отказываться от важных для себя решений, стоит поискать поддержку за пределами этих отношений.',
    },
    en: {
      heard: [
        'Can’t you manage without me?',
        'Will you make up your own mind for once?',
      ],
      support:
        'Talking with someone close can help you hear your own thoughts. Wanting support is natural. Even when you ask for advice, you can choose a different path.',
      facets: [
        'I can work out a solution with someone else.',
        'A familiar voice helps after a hard day.',
        'Guessing what people expect of me is tiring.',
        'Sometimes I agree to keep things warm between us.',
        'I want to name my own wish first.',
        'I value being able to disagree and still feel close.',
      ],
      scenes: [
        'I want soup. You suggest sharing a pizza and I’m already nodding. The waiter is still here. This time I manage to order soup too.',
        'I know exactly which flat to choose. I dial Mum and realise I just want to share my excitement. That’s where I start.',
        'Two job offers sit on the desk. I ask a friend to sit beside me as I write my reply. The sound of his keyboard is enough.',
      ],
      views: [
        [
          'You want me to decide everything',
          'Stay with me while I choose. I’ll make the decision.',
        ],
        [
          'Anything works for you',
          'I sometimes answer too fast. Give me a little time to think.',
        ],
      ],
      accept: 'Attachment, enjoying shared activities and asking for advice.',
      watch:
        'If fear of losing a relationship leads you to endure humiliation or give up important choices, consider seeking support outside that relationship.',
    },
  },
  OBC: {
    ru: {
      heard: [
        'Можно хоть раз без списка?',
        'Опять переделываешь за всеми.',
      ],
      support:
        'Когда договорённости ясны, бывает легче расслабиться. Ваша любовь к порядку может быть частью заботы о людях. Полезно оставить им выбор, какую помощь принять и как сделать свою часть.',
      facets: [
        'Я замечаю детали, которые легко пропустить.',
        'Я отдыхаю спокойнее, когда важное записано.',
        'Меня выматывает постоянная смена планов.',
        'В неопределённости я перепроверяю даже знакомые вещи.',
        'Хочу заранее решать, когда работа уже достаточно хороша.',
        'Мне помогает ясная договорённость о том, кто за что отвечает.',
      ],
      scenes: [
        'Мы уезжаем в отпуск утром. Я складываю в папку билеты, страховку и адрес отеля. Когда папка закрыта, я наконец начинаю предвкушать море.',
        'Коллега присылает таблицу. Все цифры сходятся. Мне хочется полчаса переставлять столбцы, но я вспоминаю, что работать завтра с ней будет он.',
        'Воскресенье. Я обещаю себе сесть за пианино, как только разберу почту. К вечеру писем всё ещё много. Закрываю ноутбук на одну песню.',
      ],
      views: [
        [
          'Ты мне не доверяешь',
          'Мне спокойнее, если мы заранее договоримся, как проверим результат.',
        ],
        [
          'Ты не умеешь отдыхать',
          'Мне трудно остановиться на середине. Давай выберем время, когда отложим дела.',
        ],
      ],
      accept: 'Удовольствие от точности, списки и желание заранее знать план.',
      watch:
        'Если переделки регулярно отнимают сон, отдых или свободу других людей делать по-своему, договоритесь о достаточном результате и времени остановки.',
    },
    en: {
      heard: [
        'Can we skip the list for once?',
        'Redoing everyone’s work again?',
      ],
      support:
        'Clear agreements can make it easier to relax. Your love of order can be part of how you care for people. Leave others room to choose what help to accept and how to do their part.',
      facets: [
        'I notice details that are easy to miss.',
        'I relax more easily once important things are written down.',
        'Constant changes of plan wear me down.',
        'In uncertainty I double-check even familiar things.',
        'I want to decide in advance when the work will be good enough.',
        'A clear agreement about who does what helps me.',
      ],
      scenes: [
        'We leave for our holiday tomorrow. I put the tickets, insurance and hotel address in one folder. Once it closes I finally start looking forward to the sea.',
        'A colleague sends a spreadsheet. The numbers add up. I want to spend half an hour moving columns, then remember who will use it tomorrow.',
        'Sunday. I promise myself I’ll play the piano once I clear my inbox. By evening there are still plenty of emails. I close the laptop for one song.',
      ],
      views: [
        [
          'You don’t trust me',
          'I feel calmer if we agree in advance how to check the result.',
        ],
        [
          'You never relax',
          'Stopping midway is hard for me. Let’s pick a time to put things aside.',
        ],
      ],
      accept: 'Enjoying precision, keeping lists and wanting to know the plan beforehand.',
      watch:
        'If revisions regularly cost you sleep, rest or other people’s freedom to work their way, agree on a good enough result and a stopping time.',
    },
  },
}

export function portraitStory(code: PersonalityTypeCode, lang: 'ru' | 'en') {
  return stories[code]?.[lang]
}
