import type { Chapter, Pair, Trio } from './experience-chapters'

// Сопоставление ключей и источников в docs/personal-book-research.md.
export const everydayChapters = {
  feelings: {
    book: {
      title: 'Brené Brown. Atlas of the Heart',
      url: 'https://www.penguinrandomhouse.com/books/557596/atlas-of-the-heart-by-brene-brown-phd-msw/',
    },
    links: [
      [
        'Cognitive-emotional processing',
        'https://pubmed.ncbi.nlm.nih.gov/33787442/',
      ],
      [
        'TAS-20 · 25 years',
        'https://pubmed.ncbi.nlm.nih.gov/32007790/',
      ],
    ],
    ru: {
      intro:
        'О чём-то важном иногда проще рассказать по минутам, чем ответить на вопрос о чувствах. Заметить перемену в теле, понять, какая это эмоция, и объяснить её другому можно в разное время.',
      limit:
        'Часть вопросов касается реакции на чужие слёзы. Неловкость в такой ситуации мало говорит о глубине собственных чувств.',
      title: 'Уже в лифте',
      example:
        'После встречи Аня помнит каждую реплику. Только в лифте замечает, как крепко сжимает ключи. К вечеру появляется слово «обидно». Ей хотелось, чтобы коллеги упомянули её вклад.',
      heard: [
        'Тебе вообще есть до этого дело?',
        'Скажи уже, что с тобой.',
      ],
      support:
        'Можно начать с того, в чём вы уверены. Даже «я пока не знаю» даёт собеседнику ориентир, если понятно, когда вы вернётесь к разговору.',
      facets: [
        'Я помню, что именно произошло.',
        'Мне помогает записать пару фактов в тишине.',
        'Я теряюсь, когда нужен немедленный ответ.',
        'Иногда начинаю пересказывать весь день.',
        'Пробую назвать два возможных чувства.',
        'Могу показать заботу делом, пока ищу слова.',
      ],
      scenes: [
        'На вручении диплома улыбаюсь. Только дома понимаю, что больше всего чувствую облегчение.',
        'Друг плачет. Подвигаю к нему воду. Боюсь, что мои слова будут не к месту.',
        'Пишу «всё нормально», стираю. Хочу сказать, что после вчерашнего разговора мне тяжело, хотя пока не пойму почему.',
      ],
      views: [
        [
          'Равнодушие',
          'Я ещё разбираюсь, что меня задело.',
        ],
        [
          'Уход в детали',
          'Мне легче начать с того, что я точно помню.',
        ],
      ],
      accept: 'Можно заметить чувство позже и уточнить свой ответ.',
      watch:
        'Если часто удаётся заметить перегрузку только после срыва, стоит поискать поддержку в распознавании ранних сигналов.',
      step: 'Запишите событие, телесное ощущение и то, чего сейчас хочется. Название эмоции можно дописать позже.',
      quotes: [
        'Я знаю, что мне тяжело. Вернусь к разговору после ужина.',
        'Можешь немного посидеть рядом, пока я подбираю слова?',
      ],
      note: 'Начните с описаний похожих переживаний. Сравните разочарование и сожаление. Книга на английском.',
      reasons: [
        'О разных сторонах распознавания эмоций.',
        'Обзор свойств TAS-20. В Архетесте другие вопросы.',
      ],
    },
    en: {
      intro:
        'Sometimes you can describe every minute of an event before you can say how you feel. Noticing a bodily change, identifying an emotion and telling someone about it can happen at different times.',
      limit:
        'Some items concern reactions to someone crying. Feeling awkward there tells us little about the depth of your feelings.',
      title: 'In the lift',
      example:
        'Anna remembers every word of the meeting. In the lift she notices how tightly she is gripping her keys. By evening she has a word for it. Hurt. She wanted the team to mention her contribution.',
      heard: [
        'Do you even care?',
        'Just tell me what’s wrong.',
      ],
      support:
        'Start with what you know. Even “I don’t know yet” can help when the other person knows when you will return.',
      facets: [
        'I remember what happened.',
        'It helps to write down a few facts in peace.',
        'An immediate answer can feel impossible.',
        'I sometimes retell the whole day.',
        'I try two possible words for the feeling.',
        'I can show care while I look for words.',
      ],
      scenes: [
        'I smile at graduation. Only at home do I realise what I feel most is relief.',
        'A friend is crying. I pass them water, worried that I’ll say the wrong thing.',
        'I type “fine” and delete it. Yesterday’s talk still hurts and I can’t say why.',
      ],
      views: [
        [
          'Indifference',
          'I’m still working out what hurt.',
        ],
        [
          'Getting lost in details',
          'It helps to start with what I remember.',
        ],
      ],
      accept: 'You can recognise a feeling later and revise your answer.',
      watch:
        'If you often only notice overload after reaching breaking point, consider support with spotting early signals.',
      step: 'Note the event, a sensation and what you want right now. Add a feeling word later.',
      quotes: [
        'I know this is hard for me. I’ll come back to it after dinner.',
        'Could you sit with me while I find the words?',
      ],
      note: 'Start with neighbouring experiences. Compare disappointment and regret.',
      reasons: [
        'Different aspects of identifying feelings.',
        'A review of TAS-20. Archetest uses different items.',
      ],
    },
  },
  closeness: {
    book: {
      title: 'Sue Johnson. Hold Me Tight',
      url: 'https://www.hachettebookgroup.com/titles/sue-johnson/hold-me-tight/9780316031998/',
    },
    links: [
      [
        'ECR-RS',
        'https://labs.psychology.illinois.edu/~rcfraley/measures/relstructures.htm',
      ],
      [
        'Fraley et al.',
        'https://pubmed.ncbi.nlm.nih.gov/21443364/',
      ],
    ],
    ru: {
      intro:
        'Можно беспокоиться, что связь ослабла, и в то же время отступать, когда разговор становится очень личным. Здесь два вопроса. Насколько пугает возможная потеря связи? Каково вам, когда другой подходит ближе?',
      limit:
        'Сейчас в каждой из двух шкал по 20 вопросов. Вспомните одни безопасные близкие отношения за последние полгода. В другой связи вы можете чувствовать себя иначе. Если рядом с человеком небезопасно, дистанция может быть способом себя защитить.',
      title: 'Один пропущенный звонок',
      example:
        'Илья весь вечер проверял телефон. Когда Лиза перезвонила и спросила, что он чувствовал, ему захотелось закончить разговор. Ему хватило бы сейчас просто услышать её голос.',
      heard: [
        'Ты же сам хотел поговорить.',
        'Тебе всегда мало внимания.',
      ],
      support:
        'Потребность в контакте и готовность к откровенности могут меняться независимо. Можно договориться о коротком звонке, а сложный разговор оставить на завтра.',
      facets: [
        'Я замечаю перемены в общении.',
        'Мне легче, когда известна следующая встреча.',
        'Долгое молчание оставляет место догадкам.',
        'Я могу отдалиться в самый личный момент.',
        'Пробую уточнить, что означает пауза.',
        'Мне помогает близость без обязательного разговора.',
      ],
      scenes: [
        'Читаю «занят» и уже мысленно перебираю вчерашние слова.',
        'Мне хочется обнять подругу. Обсуждать ссору при всех пока рано.',
        'Мы молча идём за хлебом. На обратном пути мне легче заговорить.',
      ],
      views: [
        [
          'Недоверие',
          'Хочу проверить свою догадку.',
        ],
        [
          'Холодность',
          'Сейчас мне по силам короткая встреча.',
        ],
      ],
      accept: 'Можно соскучиться и по-прежнему нуждаться в личном пространстве.',
      watch:
        'Если приходится добиваться контакта вопреки отказу, остановитесь. При угрозах и контроле на первом месте ваша безопасность.',
      step: 'Разделите приглашение и тему разговора. Оставьте другому возможность отказаться.',
      quotes: [
        'Я скучаю. Хочешь немного прогуляться?',
        'Если планы изменились, дай знать, когда сможешь.',
      ],
      note: 'Начните с разговора о повторяющихся ссорах. Примеры для пар, английское издание.',
      reasons: [
        'Две оси для разных близких связей.',
        'Почему опыт одной связи нельзя переносить на все отношения.',
      ],
    },
    en: {
      intro:
        'You can worry about losing touch and pull back when a conversation gets intimate. How worrying is a possible loss of connection? What happens when someone draws closer?',
      limit:
        'Each of these two scales now has 20 questions. Think about one safe, close relationship over the past six months. You may feel differently in other relationships. When you feel unsafe, keeping your distance can help protect you.',
      title: 'One missed call',
      example:
        'Eli checked his phone all evening. When Lisa called back and asked how he had felt, he wanted to hang up. For now it was enough to hear her voice.',
      heard: [
        'You wanted to talk!',
        'No amount of attention is enough.',
      ],
      support:
        'Wanting contact and feeling ready to open up can vary independently. A short call today can leave room for a deeper talk tomorrow.',
      facets: [
        'I notice changes in contact.',
        'Knowing our next meeting helps.',
        'Silence leaves me guessing.',
        'I may pull away in a tender moment.',
        'I try asking what a pause means.',
        'I enjoy being close without having to talk.',
      ],
      scenes: [
        'I read “busy” and replay yesterday’s conversation.',
        'I want to hug my friend. I’m not ready to discuss the row in public.',
        'We walk to the bakery in silence. On our way back it’s easier to talk.',
      ],
      views: [
        [
          'Distrust',
          'I want to check my guess.',
        ],
        [
          'Coldness',
          'I have energy for a short visit.',
        ],
      ],
      accept: 'You can miss someone and still want space.',
      watch:
        'If you keep seeking contact after a refusal, stop. When threats or control are involved, put safety first.',
      step: 'Separate an invitation from a difficult subject. Leave room to decline.',
      quotes: [
        'I miss you. Would you like a short walk?',
        'If plans change, could you let me know when you can?',
      ],
      note: 'Begin with the conversation about recurring arguments. The examples focus on couples.',
      reasons: [
        'Two dimensions across close relationships.',
        'Why findings about one bond may not carry over to another.',
      ],
    },
  },
  protest: {
    book: {
      title: 'Nedra Glover Tawwab. Set Boundaries, Find Peace',
      url: 'https://www.penguinrandomhouse.com/books/647316/set-boundaries-find-peace-by-nedra-glover-tawwab/',
    },
    links: [
      [
        'Aggression by omission',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC10873065/',
      ],
      [
        'Test of Passive Aggression',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC8107391/',
      ],
    ],
    ru: {
      intro:
        'У просьбы есть неудобный момент. Кажется, что отказ обидит, и «конечно» вырывается раньше, чем вы успеваете подумать. Позже согласие может смениться злостью. Особенно важно заметить момент, когда задержкой уже хочется кого-то проучить.',
      limit:
        'Почти все варианты с баллами здесь связаны с другими шкалами. Забывчивость, страх последствий и намеренное бездействие выглядят похоже. Намерение по баллу неизвестно.',
      title: 'Коробки в коридоре',
      example:
        'Петя согласился помочь с переездом. К пятнице он злится, что его даже не спросили о планах. Уже хочется не взять трубку. А сестра рассчитывает на машину.',
      heard: [
        'Ты ведь согласился.',
        'Почему всегда надо напоминать?',
      ],
      support:
        'Злость может подсказать, что договорённость пора пересмотреть. У другого человека остаётся право вовремя узнать, на что рассчитывать.',
      facets: [
        'Я замечаю, когда на меня давят.',
        'Мне нужна минута до ответа.',
        'Мне трудно отказать при всех.',
        'Иногда я тяну с ответом в знак протеста.',
        'Пробую предупреждать о перемене планов.',
        'Мне легче договориться без зрителей.',
      ],
      scenes: [
        'В чате уже распределили мой выходной. Печатаю «ок» и останавливаюсь.',
        'Третий раз откладываю письмо. Понимаю, что хочу, чтобы начальник поволновался.',
        'Признаюсь сестре, что не хочу ехать. Мы успеваем найти машину.',
      ],
      views: [
        [
          'Безразличие',
          'Я злюсь из-за того, как мы договорились.',
        ],
        [
          'Согласие',
          'Мне было страшно отказать.',
        ],
      ],
      accept: 'Вы вправе взять время перед обещанием.',
      watch:
        'Если другим регулярно приходится расплачиваться за молчание, важно признать последствия и договориться о возмещении.',
      step: 'Назовите обещание, реальное ограничение и время, когда дадите точный ответ.',
      quotes: [
        'Я поторопился с согласием. Могу помочь только утром.',
        'Дай мне до вечера проверить планы.',
      ],
      note: 'О границах на работе и в семье. Попробуйте один пример отказа из английского издания.',
      reasons: [
        'Намеренное бездействие как отдельный случай.',
        'Как исследуют пассивную агрессию в опросниках.',
      ],
    },
    en: {
      intro:
        'A yes can slip out before you have time to think. Later, anger may take its place. Notice the point where a delay starts to feel like a way to teach someone a lesson.',
      limit:
        'Nearly all scoring options also contribute to other scales. Forgetfulness, fear and deliberate inaction can look alike. A score cannot establish intent.',
      title: 'Boxes in the hallway',
      example:
        'Pete agreed to help his sister move. By Friday he resents that nobody asked about his plans. He wants to ignore the phone. His sister is counting on his car.',
      heard: [
        'But you said yes.',
        'Why do I always have to remind you?',
      ],
      support: 'Anger can signal a need to renegotiate. The other person still deserves time to make plans.',
      facets: [
        'I notice pressure.',
        'I need a minute before I answer.',
        'Saying no in public is hard.',
        'I sometimes delay a reply in protest.',
        'I practise giving early notice.',
        'It helps to negotiate in private.',
      ],
      scenes: [
        'The group chat has planned my day off. I start typing “OK” and stop.',
        'I put off the email again. I realise I want my boss to worry.',
        'I tell my sister I don’t want to drive. We have time to find a car.',
      ],
      views: [
        [
          'Indifference',
          'I’m upset about how we agreed.',
        ],
        [
          'Agreement',
          'I was afraid to refuse.',
        ],
      ],
      accept: 'You can take time before committing.',
      watch: 'If others repeatedly pay for your silence, acknowledge the impact and agree on a repair.',
      step: 'Name the promise, your limit and when you can confirm.',
      quotes: [
        'I agreed too quickly. I can help in the morning only.',
        'Give me until tonight to check my plans.',
      ],
      note: 'Explore boundaries at home and at work. Try one example of declining a request.',
      reasons: [
        'Deliberate omission as a specific case.',
        'How questionnaires approach passive aggression.',
      ],
    },
  },
  candour: {
    book: {
      title: 'Marshall Rosenberg. Nonviolent Communication: A Language of Life',
      url: 'https://nonviolentcommunication.com/product/nvc/',
    },
    links: [
      [
        'You can handle the truth',
        'https://pubmed.ncbi.nlm.nih.gov/30148388/',
      ],
      [
        'Prosocial lies',
        'https://pubmed.ncbi.nlm.nih.gov/34537461/',
      ],
    ],
    ru: {
      intro:
        'Полезно различать факт, собственное впечатление и совет. «Я потерял нить на третьем слайде» оставляет больше места для разговора, чем «никто ничего не понял».',
      limit:
        'Вопросы DIR затрагивают прямоту, несогласие и выход из неловких ситуаций. Здесь нельзя проверить правдивость человека.',
      title: 'За минуту до выхода',
      example:
        'Подруга уже стоит за кулисами. Вы заметили ошибку в дате и ещё десять мест, которые можно улучшить. Что ей пригодится прямо сейчас?',
      heard: [
        'Можно было помягче.',
        'Тебя никто не спрашивал.',
      ],
      support:
        'Можно говорить открыто и выбирать момент. Собеседнику бывает важно решить, какую обратную связь он готов услышать.',
      facets: [
        'Я могу назвать конкретную проблему.',
        'Мне проще обсудить дело наедине.',
        'Меня утомляют намёки.',
        'Иногда выдаю оценку за факт.',
        'Учусь спрашивать о нужной глубине разбора.',
        'Могу честно сказать, где сомневаюсь.',
      ],
      scenes: [
        'На репетиции я отмечаю слишком быстрый переход. Делаем паузу, и мысль становится яснее.',
        'Друг показывает рисунок. Я уже вижу, где поправить свет, а он просто радуется первой работе.',
        'После совещания уточняю наедине, почему поменялось решение.',
      ],
      views: [
        [
          'Резкость',
          'Я хочу предупредить об одной ошибке.',
        ],
        [
          'Уверенность во всём',
          'Это моё впечатление. Я могу ошибаться.',
        ],
      ],
      accept: 'Можно сказать, что вам что-то не подходит.',
      watch:
        'Если человек просит прекратить разбор, уважайте это. За публичную насмешку можно извиниться без оправданий.',
      step: 'Отделите одну поправимую деталь от общей оценки. Спросите, когда уместно её обсудить.',
      quotes: [
        'У меня есть одно замечание к дате. Сказать сейчас?',
        'Тебе хочется, чтобы я порадовался вместе с тобой или посмотрел как редактор?',
      ],
      note: 'В английском издании найдите раздел о наблюдении без оценки и перепишите одну фразу.',
      reasons: [
        'Ожидания перед честным разговором.',
        'Как люди оценивают мотивы собеседника.',
      ],
    },
    en: {
      intro:
        'A fact, an impression and a suggestion do different jobs. “I lost the thread on slide three” leaves more room for discussion than “nobody understood”.',
      limit: 'DIR includes directness, disagreement and leaving awkward situations. It cannot verify truthfulness.',
      title: 'One minute to go',
      example:
        'Your friend is backstage. You spot an incorrect date and ten other things to improve. What would help her right now?',
      heard: [
        'You could be gentler.',
        'Nobody asked you.',
      ],
      support: 'You can be open and choose your moment. A listener may want to decide how much feedback to receive.',
      facets: [
        'I can name a specific problem.',
        'I prefer private feedback.',
        'Hints wear me out.',
        'I sometimes present opinions as facts.',
        'I ask how much detail is wanted.',
        'I can admit uncertainty.',
      ],
      scenes: [
        'I point out a rushed transition during rehearsal. A pause makes the idea clearer.',
        'My friend shows me a drawing. I see how to fix the lighting while he celebrates his first sketch.',
        'After the meeting I ask privately why the decision changed.',
      ],
      views: [
        [
          'Harshness',
          'I want to flag one error.',
        ],
        [
          'Certainty',
          'That is my impression. I could be wrong.',
        ],
      ],
      accept: 'You may say when something doesn’t work for you.',
      watch: 'Stop when feedback is declined. If you mocked someone in public, apologise without excuses.',
      step: 'Pick one detail someone can fix and ask when to discuss it.',
      quotes: [
        'I noticed something about the date. Is now a good time?',
        'Would you like me to celebrate with you or read this as an editor?',
      ],
      note: 'Look for observation without evaluation and rewrite a sentence.',
      reasons: [
        'Expectations before honest conversations.',
        'How people interpret a speaker’s motives.',
      ],
    },
  },
  resonance: {
    book: {
      title: 'Jamil Zaki. The War for Kindness',
      url: 'https://www.penguinrandomhouse.com/books/550616/the-war-for-kindness-by-jamil-zaki/',
    },
    links: [
      [
        'Empathy and compassion',
        'https://pubmed.ncbi.nlm.nih.gov/25247366/',
      ],
      [
        'Empathic concern and the desire to help',
        'https://pubmed.ncbi.nlm.nih.gov/29202653/',
      ],
      ['The QCAE: A Questionnaire of Cognitive and Affective Empathy', 'https://pubmed.ncbi.nlm.nih.gov/21184334/'],
    ],
    ru: {
      intro:
        'В комнате кто-то заплакал. Можно тоже почувствовать ком в горле, понять возможную причину слёз или предложить помощь. Каждое из этих событий может произойти отдельно.',
      limit:
        'В этой шкале сейчас 20 вопросов. Пять ситуаций общие с «Физической бронёй». В них один ответ даёт баллы только по одной из двух шкал. Можно по-разному откликаться на чужую радость и чужое горе.',
      title: 'На кухне после гостей',
      example:
        'После тяжёлого разговора с другом у Веры всё ещё дрожат руки. Она открывает окно, наливает воды, а потом уточняет, нужен ли ему звонок утром.',
      heard: [
        'Ты всё принимаешь близко к сердцу.',
        'Как ты можешь так спокойно сидеть?',
      ],
      support:
        'Отзываться можно по-разному. Спокойная помощь тоже бывает внимательной. А сильная реакция оставляет право на перерыв.',
      facets: [
        'Я замечаю смену атмосферы.',
        'После тяжёлой беседы мне помогает прогулка.',
        'Чужое напряжение долго остаётся со мной.',
        'Иногда бросаюсь решать чужую задачу.',
        'Проверяю догадки о чувствах собеседника.',
        'Я могу предложить конкретную помощь.',
      ],
      scenes: [
        'Вхожу на кухню после ссоры и невольно снижаю голос.',
        'Мой друг получил работу. Я весь день улыбаюсь, вспоминая его звонок.',
        'Сосед рассказывает о потере. Я молча несу его сумку до дома.',
      ],
      views: [
        [
          'Отстранённость',
          'Я рядом и слушаю.',
        ],
        [
          'Суета',
          'Я тоже волнуюсь и хочу понять, что поможет.',
        ],
      ],
      accept: 'Можно заботиться о ком-то и беречь собственные силы.',
      watch: 'Если после каждого разговора вам трудно вернуться к своим делам, обсудите длительность и время встреч.',
      step: 'Сначала отметьте собственное состояние. Потом уточните, чего хочет другой.',
      quotes: [
        'Я могу послушать ещё десять минут.',
        'Тебе сейчас нужна компания или помощь с делами?',
      ],
      note: 'Ищите в английской книге истории о заботе в трудных обстоятельствах.',
      reasons: [
        'Переживание, понимание и сострадание.',
        'Почему беспокойство и желание помочь изучают отдельно.',
        'Как исследователи различают понимание другого и собственный эмоциональный отклик.',
      ],
    },
    en: {
      intro:
        'When someone cries, you might feel a lump in your throat, guess what happened or offer help. Each can happen on its own.',
      limit:
        'This scale now has 20 questions. Five situations also appear in Physical armour. In those situations, an answer can score on only one of the two scales. Your response to joy may differ from your response to distress.',
      title: 'After the guests leave',
      example:
        'Vera’s hands still shake after a difficult conversation. She opens a window, pours water and asks whether her friend wants a call tomorrow.',
      heard: [
        'You take everything to heart.',
        'How can you sit there so calmly?',
      ],
      support: 'Quiet help can show care. A strong response can leave you needing a break.',
      facets: [
        'I notice shifts in the room.',
        'A walk helps after a difficult talk.',
        'Other people’s tension stays with me.',
        'I sometimes rush to fix things.',
        'I check my guesses about feelings.',
        'I can offer practical help.',
      ],
      scenes: [
        'I walk into the kitchen after a row and lower my voice.',
        'My friend got the job. Remembering his call keeps me smiling all day.',
        'A neighbour speaks of a loss. I carry their bag home in silence.',
      ],
      views: [
        [
          'Distance',
          'I’m here and listening.',
        ],
        [
          'Fussing',
          'I’m anxious too and want to know what helps.',
        ],
      ],
      accept: 'You can care and still protect your energy.',
      watch: 'If every talk leaves you unable to return to daily life, discuss when and how long to meet.',
      step: 'Notice your own state before asking what the other person wants.',
      quotes: [
        'I can listen for ten more minutes.',
        'Would company or practical help be more useful?',
      ],
      note: 'Look for stories of caring in difficult circumstances.',
      reasons: [
        'Sharing emotions, understanding and compassion.',
        'Why concern and willingness to help are studied separately.',
        'How researchers distinguish understanding another person from sharing a feeling.',
      ],
    },
  },
  interests: {
    book: {
      title: 'Devon Price. Unmasking Autism',
      url: 'https://www.penguinrandomhouse.com/books/688819/unmasking-autism-by-devon-price-phd/9780593235256/',
    },
    links: [
      [
        'Special interests and subjective wellbeing',
        'https://pubmed.ncbi.nlm.nih.gov/29427546/',
      ],
      [
        'Special Interests in Autism',
        'https://pubmed.ncbi.nlm.nih.gov/42557913/',
      ],
      [
        'Access Points: Understanding Special Interests Through Autistic Narratives',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC11937755/',
      ],
    ],
    ru: {
      intro:
        'Изучать маршруты трамваев можно ради удовольствия, ясности или общения с такими же увлечёнными людьми. У любимой темы есть ценность, даже если она никогда не станет профессией.',
      limit:
        'В этой шкале сейчас 20 вопросов. Вопрос о пропущенной еде входит и в «Физическую броню». Полезно отдельно заметить, как много вам даёт увлечение и насколько легко переключиться, когда это нужно.',
      title: 'Карта на всю стену',
      example:
        'Даша рисует исчезнувшие остановки на старой карте. После шумной смены линии успокаивают. В воскресенье ей особенно приятно, когда дедушка узнаёт на карте свой двор.',
      heard: [
        'Опять ты про это.',
        'И какая от этого польза?',
      ],
      support:
        'Любимый предмет может дать общий язык с другим человеком. При этом слушатель вправе выбрать, сколько времени у него есть.',
      facets: [
        'Я умею долго исследовать один вопрос.',
        'Мне приятно вернуться к знакомой теме.',
        'Мне трудно прерваться на середине.',
        'Я могу пропустить обед.',
        'Оставляю заметку о следующем шаге.',
        'Спрашиваю, интересны ли подробности.',
      ],
      scenes: [
        'Нахожу старый билет и час выясняю, где он продавался.',
        'На встрече впервые слышу от другого человека название моей любимой модели. Сразу есть о чём говорить.',
        'Пора выходить. Фотографирую разложенные детали, чтобы потом быстро продолжить.',
      ],
      views: [
        [
          'Зацикленность',
          'В этой теме я отдыхаю.',
        ],
        [
          'Монолог',
          'Я увлёкся. Скажи, если хватит.',
        ],
      ],
      accept: 'Для удовольствия от занятия не нужно оправдание.',
      watch: 'Если регулярно не хватает времени на еду, сон или обязательства, стоит защитить и эти части дня.',
      step: 'До начала наметьте удобную точку остановки. Запишите, с чего начнёте в следующий раз.',
      quotes: [
        'Мне важно немного времени на свою тему.',
        'Хочешь короткую версию или рассказ со всеми деталями?',
      ],
      note:
        'Личные истории в английской книге об опыте аутичных людей. Сравните условия, в которых легко делиться увлечением.',
      reasons: [
        'Интересы и благополучие в самоотчётах аутичных взрослых.',
        'Функции увлечений, включая отдых и обучение.',
        'Как общее увлечение помогает знакомиться и поддерживать связь. Рассказы аутичных людей.',
      ],
    },
    en: {
      intro:
        'Mapping tram routes can bring pleasure, structure or company. A favourite subject has value even if it never becomes a career.',
      limit:
        'This scale now has 20 questions. One about missing a meal also appears in Physical armour. Consider what your interest gives you and how easily you can switch tasks when you need to.',
      title: 'A map across the wall',
      example:
        'Daria traces disused stops on an old map. The lines soothe her after a noisy shift. On Sunday her grandfather recognises his childhood street.',
      heard: [
        'That again?',
        'What good is it?',
      ],
      support: 'A shared interest can open a conversation. A listener can also decide how much time they have.',
      facets: [
        'I can explore a question for hours.',
        'Returning to a familiar topic feels good.',
        'Stopping halfway is difficult.',
        'I may miss lunch.',
        'I leave a note about the next step.',
        'I ask whether details are welcome.',
      ],
      scenes: [
        'I find an old ticket and spend an hour tracing its origin.',
        'Someone at a party knows my favourite model. Suddenly we have a lot to discuss.',
        'It’s time to go. I photograph the parts on the table to make restarting easier.',
      ],
      views: [
        [
          'Fixation',
          'This is how I relax.',
        ],
        [
          'Monologue',
          'I got carried away. Tell me if that’s enough.',
        ],
      ],
      accept: 'You don’t need to justify enjoying a hobby.',
      watch: 'If meals, sleep or commitments keep slipping, protect time for those too.',
      step: 'Choose a stopping point and note where to begin next time.',
      quotes: [
        'Time for my interest matters to me.',
        'Would you like the short version or the full story?',
      ],
      note: 'Read accounts of autistic lives. Compare situations where it is easy to share a passion.',
      reasons: [
        'Interests and wellbeing reported by autistic adults.',
        'Functions of interests including coping and learning.',
        'Autistic people describe how a shared interest can help them connect.',
      ],
    },
  },
  fairness: {
    book: {
      title: 'Kibeom Lee & Michael C. Ashton. The H Factor of Personality',
      url: 'https://www.hexaco.org/books',
    },
    links: [
      [
        'HEXACO-PI-R',
        'https://hexaco.org/scaledescriptions',
      ],
      [
        'The Nomological Net of the HEXACO Model',
        'https://pubmed.ncbi.nlm.nih.gov/32324493/',
      ],
    ],
    ru: {
      intro:
        'В общем проекте можно честно назвать свой вклад, заметить чужую работу и договориться о деньгах. Искренность, справедливость, отношение к привилегиям и скромность проявляются в разных решениях.',
      limit:
        'Эта шкала объединяет 20 авторских вопросов о последних шести месяцах. Суммарный балл не позволяет оценить четыре грани HEXACO по отдельности или судить о порядочности человека.',
      title: 'Подпись под фотографией',
      example:
        'Лена сняла серию портретов. Съёмку придумал Игорь, а место нашла Яна. В журнале под снимками осталось одно имя. Лена предлагает подписать, кто что сделал.',
      heard: [
        'Скромнее надо быть.',
        'Зачем делить заслуги?',
      ],
      support: 'Просить о справедливой оплате и вслух признавать свой вклад вполне совместимо с уважением к команде.',
      facets: [
        'Я замечаю невидимую работу.',
        'Мне проще, когда правила известны заранее.',
        'Меня задевают двойные стандарты.',
        'Я могу умолчать о своём вкладе.',
        'Пробую заранее обсуждать условия.',
        'Я называю, за что благодарен другому.',
      ],
      scenes: [
        'В смете нет времени на подготовку. Прошу учесть и эти часы.',
        'Мне предлагают пройти без очереди по знакомству. Уточняю, кого тогда отодвинут.',
        'Принимаю благодарность за доклад и называю коллегу, который проверил цифры.',
      ],
      views: [
        [
          'Торг',
          'Хочу заранее понять условия.',
        ],
        [
          'Самореклама',
          'Хочу точно описать свой вклад.',
        ],
      ],
      accept: 'Можно гордиться хорошо сделанным делом и принимать благодарность.',
      watch: 'Если от вас ждут постоянной бесплатной помощи, полезно заново обсудить объём и оплату.',
      step: 'До начала работы запишите роли, оплату и порядок подписей. Оставьте возможность уточнить вклад в конце.',
      quotes: [
        'Мне важно, чтобы подготовка тоже учитывалась.',
        'Давайте сверим, кого ещё нужно поблагодарить.',
      ],
      note: 'В английской книге о факторе H сравните отношение к выгоде и к статусу.',
      reasons: [
        'Определения четырёх граней в исходной модели.',
        'Обзор связей HEXACO с другими показателями.',
      ],
    },
    en: {
      intro:
        'In a shared project you can name your contribution, recognise others and discuss pay. Sincerity, fairness, attitudes to privilege and modesty can show up in different decisions.',
      limit:
        'This scale combines 20 original questions about the past six months into one score. It cannot rate the four HEXACO facets separately or certify someone’s integrity.',
      title: 'A photo credit',
      example:
        'Lena took the portraits. Igor proposed the shoot and Jana found the location. Only one name appeared in print. Lena suggests listing what each person did.',
      heard: [
        'Be more modest.',
        'Why divide the credit?',
      ],
      support: 'Asking for fair pay and naming your work can go together with respect for the team.',
      facets: [
        'I notice invisible work.',
        'Clear rules help me.',
        'Double standards upset me.',
        'I may omit my own contribution.',
        'I practise agreeing terms early.',
        'I name what I appreciate in others.',
      ],
      scenes: [
        'The quote leaves out preparation. I ask to include those hours.',
        'A friend offers to let me skip a queue. I ask who would have to wait.',
        'I accept thanks for my talk and credit the colleague who checked the figures.',
      ],
      views: [
        [
          'Haggling',
          'I want clear terms up front.',
        ],
        [
          'Self-promotion',
          'I want an accurate account of my work.',
        ],
      ],
      accept: 'You can take pride in good work and accept thanks.',
      watch: 'When unpaid help becomes expected, revisit scope and compensation.',
      step: 'Agree roles, pay and credits at the start. Review contributions at the end.',
      quotes: [
        'I want preparation time to count too.',
        'Could we check who else deserves thanks?',
      ],
      note: 'Compare attitudes to material gain and status in the book on the H factor.',
      reasons: [
        'Four facets in the original model.',
        'A review of associations involving HEXACO.',
      ],
    },
  },
  limits: {
    book: {
      title: 'Jamil Zaki. The War for Kindness',
      url: 'https://www.penguinrandomhouse.com/books/550616/the-war-for-kindness-by-jamil-zaki/',
    },
    links: [
      [
        'Everyday sadism',
        'https://pubmed.ncbi.nlm.nih.gov/24022650/',
      ],
      [
        'Sadism and Aggressive Behavior',
        'https://pubmed.ncbi.nlm.nih.gov/30571456/',
      ],
      [
        'Glad to be sad',
        'https://www.cambridge.org/core/journals/judgment-and-decision-making/article/glad-to-be-sad-and-other-examples-of-benign-masochism/48C0EC2F04412F3CB6EBC18B5E539BE8',
      ],
    ],
    ru: {
      intro:
        'В компании кто-то подхватывает насмешку, потому что ему нравится чужое смущение. Кто-то смеётся над собой, чтобы сохранить место в группе. За похожим смехом могут стоять очень разные переживания.',
      limit:
        'SAD касается в том числе удовольствия от чужого дискомфорта. Авторская MAS объединяет уступки, терпение и выбранный дискомфорт. Их нельзя складывать. Здесь нет оценки сексуальных предпочтений, согласия или опасности человека.',
      title: 'Фото в общем чате',
      example:
        'Коля просит убрать неудачный снимок. Друзья вспоминают, что он сам вчера над ним смеялся. Автор удаляет фото и просит остальных не пересылать. Объяснять перемену настроения Коле не приходится.',
      heard: [
        'Да он сам смеялся.',
        'Потерпи, все через это проходят.',
      ],
      support:
        'Можно передумать. Даже если вчера было весело, сегодня достаточно одного «стоп». Ответственность за причинённый вред остаётся у того, кто его причинил.',
      facets: [
        'Я могу заметить чужую неловкость.',
        'Мне легче говорить без зрителей.',
        'Трудно возразить всей компании.',
        'Я иногда смеюсь, когда мне неприятно.',
        'Учусь останавливаться с первой просьбы.',
        'Могу убрать публикацию и извиниться.',
      ],
      scenes: [
        'Друг просит сменить тему. Хочется получить ещё один смешок, но я останавливаюсь.',
        'На сцене мне нравилось шутить о себе. В офисе ту же историю рассказывать не хочу.',
        'После игры мне пишут, что шутка задела. Удаляю запись и спрашиваю, что ещё могу исправить.',
      ],
      views: [
        [
          'Раз смеётся, значит согласен',
          'Мне было трудно возразить при всех.',
        ],
        [
          'Это только игра',
          'Мне неприятно. Остановимся.',
        ],
      ],
      accept: 'Вы вправе прекратить участие без объяснений. Никто не заслуживает унижения.',
      watch:
        'Если вы продолжаете после отказа или хотите причинить вред, прекратите действие, отойдите и обратитесь за помощью. При непосредственной угрозе важна экстренная помощь.',
      step: 'Уберите источник вреда и признайте свой поступок. Не требуйте немедленного прощения.',
      quotes: [
        'Я перешёл границу. Уберу запись и не буду пересылать.',
        'Пожалуйста, удали это фото. Я больше не хочу участвовать.',
      ],
      note: 'В английской книге о сопереживании ищите примеры влияния группы на поведение. Это смежная тема.',
      reasons: [
        'Экспериментальные задачи о причинении вреда.',
        'Различие между агрессией и удовольствием от боли другого.',
        'Добровольные безопасные неприятные ощущения описывают только часть темы MAS.',
      ],
    },
    en: {
      intro:
        'Someone may join a joke because they enjoy another person’s embarrassment. Someone else might laugh at themselves to fit in. Similar laughter can hide very different experiences.',
      limit:
        'SAD includes enjoyment of another’s discomfort. The custom MAS scale mixes yielding, endurance and chosen discomfort. Keep them separate. Neither assesses sexual preferences, consent or dangerousness.',
      title: 'A photo in the group chat',
      example:
        'Nick asks to take down an awkward photo. Friends remember he laughed yesterday. The person who posted it deletes it and asks others not to forward it. Nick owes no explanation.',
      heard: [
        'He laughed too.',
        'Everyone goes through it.',
      ],
      support:
        'You can change your mind. Even after a good time yesterday, one “stop” is enough today. People remain responsible for harm they cause.',
      facets: [
        'I can notice discomfort.',
        'It helps to talk privately.',
        'Challenging a whole group is hard.',
        'I sometimes laugh when uncomfortable.',
        'I practise stopping at the first request.',
        'I can remove a post and apologise.',
      ],
      scenes: [
        'A friend asks to change the subject. I want another laugh but I stop.',
        'I enjoyed joking about myself on stage. I don’t want that story told at work.',
        'After a game someone says my joke hurt. I delete the recording and ask what else I can repair.',
      ],
      views: [
        [
          'Laughter means agreement',
          'It was hard to object in public.',
        ],
        [
          'Just a game',
          'This hurts. Let’s stop.',
        ],
      ],
      accept: 'You can leave without explaining. Nobody deserves humiliation.',
      watch:
        'If you continue after a refusal or want to cause harm, stop, step away and seek help. Immediate danger calls for emergency help.',
      step: 'Remove the source of harm and acknowledge your action. Give the other person space.',
      quotes: [
        'I crossed a line. I’ll delete the recording and won’t forward it.',
        'Please delete that photo. I want to stop.',
      ],
      note: 'Look for how groups shape behaviour in this book about empathy, a related topic.',
      reasons: [
        'Experimental tasks involving harm.',
        'Aggression and pleasure at someone’s pain.',
        'Voluntary safe discomfort covers only part of MAS.',
      ],
    },
  },
  body: {
    book: {
      title: 'Matthew Walker. Why We Sleep',
      url: 'https://www.simonandschuster.com/books/Why-We-Sleep/Matthew-Walker/9781501144318',
    },
    links: [
      [
        'IASP · Terminology',
        'https://www.iasp-pain.org/resources/terminology/?ItemNumber=1698-Pain',
      ],
      [
        'NIOSH · Fatigue',
        'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod2/23.html',
      ],
      ['Going to work ill', 'https://pubmed.ncbi.nlm.nih.gov/26550958/'],
    ],
    ru: {
      intro:
        '«Могу продолжать» и «мне сейчас безопасно продолжать» — разные вопросы. Можно закончить смену и только дома заметить, насколько трудно было сосредоточиться в последний час.',
      limit:
        'В этой шкале сейчас 20 вопросов. В пяти из них один из вариантов даёт баллы за эмоциональный отклик. Обратите внимание, когда вы замечаете усталость и что помогает или мешает сделать паузу.',
      title: 'Последний рейс',
      example:
        'После длинной смены Миша дважды перечитывает номер заказа. Он собирался сесть за руль, но замечает сонливость. Машина остаётся на стоянке, домой он едет на такси.',
      heard: [
        'Ты же всегда выдерживал.',
        'Осталось совсем чуть-чуть.',
      ],
      support:
        'Для перерыва не нужно сначала доказать, что вы на пределе. Важно учитывать и условия работы, и возможность передать часть нагрузки.',
      facets: [
        'Я могу заранее предусмотреть смену.',
        'Мне помогает время без поручений.',
        'Я поздно замечаю усталость.',
        'Иногда откладываю отдых до конца списка.',
        'Планирую паузу до начала работы.',
        'Мне легче остановиться, когда есть кому передать дело.',
      ],
      scenes: [
        'Утром замечаю, что вчера трижды внёс одну строку.',
        'Собираюсь пропустить обед, но напарник уже пришёл меня сменить.',
        'В походе хочется идти в темпе группы. Прошу привал, пока ещё могу спокойно объяснить почему.',
      ],
      views: [
        [
          'Слабость',
          'Я хочу вовремя остановиться.',
        ],
        [
          'Лень',
          'Мне нужен отдых, чтобы работать безопасно.',
        ],
      ],
      accept: 'Вы вправе отдыхать до полного истощения.',
      watch:
        'При сонливости избегайте вождения и опасных задач. Если боль или усталость сохраняются, обратитесь за медицинской помощью.',
      step:
        'До нагрузки решите, когда остановитесь и кто сможет подменить. При ухудшении самочувствия остановитесь раньше.',
      quotes: [
        'Мне нужен перерыв. Передам, что осталось.',
        'Можешь подменить меня на время обеда?',
      ],
      note:
        'В английской книге найдите раздел о внимании при недосыпе. Индивидуальные ограничения обсудите со специалистом.',
      reasons: [
        'Боль как личное переживание и различие порога и переносимости.',
        'Усталость и ошибки при самооценке работоспособности.',
        'Как правила на работе и возможность взять больничный влияют на решение продолжать дела.',
      ],
    },
    en: {
      intro:
        'Being able to continue and being safe to continue are different questions. You might finish a shift and only later notice how hard it was to concentrate in the last hour.',
      limit:
        'This scale now has 20 questions. In five of them, one choice scores towards emotional resonance. Notice when you first feel tired and what makes it easier or harder to take a break.',
      title: 'Last trip',
      example:
        'After a long shift Mike reads the same order number twice. He had planned to drive but notices he’s sleepy. He leaves the car and takes a taxi.',
      heard: [
        'You always managed before.',
        'Just a little longer.',
      ],
      support: 'You can take a break before reaching your limit. Working conditions and access to cover matter too.',
      facets: [
        'I can plan a handover.',
        'Time without errands helps.',
        'I notice fatigue late.',
        'I sometimes postpone rest until the list is done.',
        'I schedule breaks in advance.',
        'Cover makes it easier to stop.',
      ],
      scenes: [
        'In the morning I see I entered the same row three times.',
        'I’m about to skip lunch when my colleague arrives to cover.',
        'On a hike I want to match the group. I ask to stop while I can still explain why.',
      ],
      views: [
        [
          'Weakness',
          'I want to stop in time.',
        ],
        [
          'Laziness',
          'I need rest to work safely.',
        ],
      ],
      accept: 'You can rest before reaching exhaustion.',
      watch: 'Avoid driving or hazardous tasks when sleepy. Seek medical advice for persistent pain or fatigue.',
      step: 'Plan when to stop and who can take over. Stop sooner if you feel worse.',
      quotes: [
        'I need a break. I’ll explain what’s left.',
        'Could you cover while I eat?',
      ],
      note: 'Find the discussion of attention after lost sleep. Discuss individual limits with a professional.',
      reasons: [
        'Pain as a personal experience, threshold and tolerance.',
        'Fatigue and errors in judging performance.',
        'How workplace rules and access to sick leave can shape a decision to keep working.',
      ],
    },
  },
} satisfies Record<string, Chapter<Pair> | Chapter<Trio>>
