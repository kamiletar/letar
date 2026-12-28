import type { Theme } from '../_lib/experience-topics'
import { AUDHD_SOURCE_URL } from '../_lib/profile-sections'
import { everydayChapters } from './everyday-chapters'
import type { PortraitStory } from './portrait-stories'
import { triadChapters } from './triad-chapters'

interface Text extends PortraitStory {
  parts?: [Trio, Trio, Trio]
  intro: string
  urgent?: string
  limit: string
  title: string
  example: string
  step: string
  quotes: [string, string]
  note: string
}
export type Pair = [string, string]
export type Trio = [string, string, string]
export type Chapter<T extends Pair | Trio> = {
  book: { title: string; url: string }
  bookRu?: { title: string; url: string }
  links: { [K in keyof T]: Pair }
} & Record<'ru' | 'en', Text & { reasons: T }>

// Источники и границы применимости по каждой теме собраны в docs/experience-research.md.
const chapters: Record<Theme, Chapter<Pair> | Chapter<Trio>> = {
  ...triadChapters,
  ...everydayChapters,
  focus: {
    book: {
      title: 'Russell A. Barkley. Taking Charge of Adult ADHD',
      url: 'https://www.guilford.com/books/Taking-Charge-of-Adult-ADHD/Russell-Barkley/9781462546855/contents',
    },
    ru: {
      intro:
        'СДВГ — синдром дефицита внимания и гиперактивности. Одному человеку трудно удержать в уме все шаги дела, другому — дождаться своей очереди в беседе. Можно часами заниматься интересной задачей и забыть отправить уже написанное письмо.',
      limit:
        'Сейчас в тесте 20 вопросов о внимании и ещё 20 об активности и импульсивности. Ответы помогают увидеть, когда возникают трудности. Для оценки СДВГ важны также их проявления с детства, в разных обстоятельствах и влияние на жизнь.',
      title: 'Письмо в черновиках',
      example:
        'Лена открывает почту, чтобы прикрепить смету. Её зовут к телефону. Вечером она уверена, что письмо ушло. В памяти остался момент, когда всё было готово.',
      heard: [
        'Если бы тебе было важно, ты бы не забыл.',
        'Ты хоть дослушай!',
      ],
      support:
        'Обидно, когда о заботе судят по одному пропущенному звонку. Намерение может быть искренним, даже если трудно вовремя о нём вспомнить. Можно признать, что друг ждал, и вместе найти способ, который поможет в следующий раз.',
      facets: [
        'Иногда я помню разговор в деталях, а обещание в конце теряю.',
        'Мне проще, когда я вижу, с какого шага продолжить.',
        'Я теряю нить, когда поручения приходят сразу в несколько чатов.',
        'Перед перерывом оставляю одну строку о том, где остановился разговор.',
        'Пришли, пожалуйста, время и адрес одним сообщением.',
        'Если перебью, можно сказать «дай закончу». Мне хочется услышать продолжение.',
      ],
      scenes: [
        'За ключами иду мимо стиральной машины. Когда развешиваю последнюю рубашку, вспоминаю, что собираюсь выходить.',
        'На совещании мысль готова раньше, чем коллега закончил. Записываю два слова на полях. Теперь можно дослушать.',
        'Ужинаю с другом и кручу кольцо. Если всё внимание уходит на то, чтобы сидеть неподвижно, я хуже слышу рассказ.',
      ],
      views: [
        [
          'Опять про меня забыл.',
          'Мне жаль, что пришлось ждать. Я поставлю напоминание на то время, когда надо выходить.',
        ],
        [
          'Тебе важнее сказать своё.',
          'Я боюсь потерять мысль и иногда спешу. Продолжи, пожалуйста.',
        ],
      ],
      accept:
        'Видимое напоминание, возможность двигаться и короткая письменная договорённость — обычные способы организовать день. Не нужно доказывать, что вы обходитесь без них.',
      watch:
        'Если похожие трудности снова и снова мешают работе, учёбе или отношениям, обсудите их со специалистом. Если они возникли недавно, особенно важно разобраться, что ещё изменилось, включая сон и самочувствие.',
      step:
        'Перед одним перерывом оставьте себе записку с действием и предметом. Например, «прикрепить смету к письму Лене». Вернувшись, проверьте, легче ли начать с этой подсказкой.',
      quotes: [
        'Я сейчас отвлекусь. Дай мне полминуты записать, на чём мы остановились.',
        'Давай в конце разговора запишем, кто что делает. Я пришлю нам обоим.',
      ],
      note:
        'Книга на английском. Начните с практических правил для взрослых. Какую часть задачи можно перенести из памяти в окружающую обстановку?',
      reasons: [
        'Почему специалист уточняет историю с детства и спрашивает о разных сферах жизни.',
        'Обзор семи качественных исследований о внешних подсказках и поддержке. Способы участников могут подходить не всем.',
      ],
    },
    en: {
      intro:
        'Attention deficit hyperactivity disorder (ADHD) can involve losing track of the steps in a task, finding it hard to wait for a turn, or both. Someone can spend hours absorbed in a project and still forget to send the finished email.',
      limit:
        'The test now has 20 questions about attention and 20 about activity and impulsivity. Your answers can help you spot when difficulties arise. An ADHD assessment also considers childhood experiences, different settings and the impact on daily life.',
      title: 'Still in drafts',
      example:
        'Lena opens an email to attach an estimate. Her phone rings. By evening she is sure the message went out. She remembers the moment everything was ready.',
      heard: [
        'You’d remember if you cared.',
        'Can you just let me finish?',
      ],
      support:
        'It hurts when someone judges how much you care by one missed call. You can mean a promise and still struggle to recall it in time. You can acknowledge the wait and find a way to make the next call easier to remember.',
      facets: [
        'I remember a conversation in detail but sometimes lose the promise at the end.',
        'It helps to see where to pick a task back up.',
        'I lose the thread when requests arrive in several chats at once.',
        'Before a break I jot down where we left off.',
        'Please send the time and address in one message.',
        'If I interrupt, you can say “let me finish”. I want to hear the rest.',
      ],
      scenes: [
        'On the way to get my keys I pass the washing machine. Hanging up the last shirt, I remember I’m supposed to be leaving.',
        'At a meeting I have an idea before my colleague finishes. I write two words in the margin. Now I can listen.',
        'Over dinner I turn a ring on my finger. When all my attention goes into sitting still, I miss more of my friend’s story.',
      ],
      views: [
        [
          'You forgot me again.',
          'I’m sorry I kept you waiting. I’ll set a reminder for when I need to leave.',
        ],
        [
          'You just want to talk.',
          'I rush because I’m afraid I’ll lose the thought. Please go on.',
        ],
      ],
      accept:
        'A visible reminder, space to move and a written agreement are ordinary ways of organising a day. You don’t have to prove you can manage without them.',
      watch:
        'If these difficulties keep affecting work, study or relationships, consider a professional assessment. If they began recently, it’s especially worth discussing what else has changed, including sleep and health.',
      step:
        'Before one break, leave yourself a note with an action and an object. Try “attach estimate to Lena’s email”. See whether the note helps you restart.',
      quotes: [
        'I’m about to switch tasks. Give me a moment to note where we are.',
        'Could we write down who does what at the end of this call? I’ll send it to us both.',
      ],
      note:
        'Start with the practical rules for adults. Which part of a task could you move out of memory and into your surroundings?',
      reasons: [
        'Why assessment covers childhood and more than one setting.',
        'A review of seven qualitative studies on practical aids and supportive relationships. What helped the participants may vary for others.',
      ],
    },
    links: [
      [
        'NICE · NG87',
        'https://www.nice.org.uk/guidance/ng87/chapter/recommendations',
      ],
      [
        'Issues in Mental Health Nursing · 2023',
        'https://pubmed.ncbi.nlm.nih.gov/37669505/',
      ],
    ],
  },
  senses: {
    book: {
      title: 'Niamh Garvey. Looking After Your Autistic Self',
      url: 'https://uk.jkp.com/products/looking-after-your-autistic-self',
    },
    ru: {
      intro:
        'При расстройствах аутистического спектра (РАС) люди могут по-разному воспринимать звуки и свет, понимать намёки, переживать смену планов. То, что со стороны выглядит как лёгкий разговор, иногда требует большой работы. У каждого свой опыт и своя потребность в поддержке.',
      limit:
        'Вопросы охватывают лишь часть опыта. Чтобы понять его, важны история развития, разные ситуации и усилия, которые могут оставаться незаметными другим.',
      title: 'Столик у кофемолки',
      example:
        'В кафе Дима просит повторить вопрос. Он слышит голос подруги, звон посуды и кофемолку одинаково отчётливо. На скамейке у кафе они ещё час обсуждают её новую работу.',
      heard: [
        'Ты же вчера прекрасно общался.',
        'Посмотри на меня, когда я говорю.',
      ],
      support:
        'Можно хотеть близости и уставать от условий, в которых проходит встреча. Вы вправе смотреть в сторону, просить ясности и выбирать тихое место. Подобрать подходящие условия можно вместе.',
      facets: [
        'Я замечаю звук лампы даже во время разговора.',
        'Мне легче понять просьбу, когда она сказана прямо.',
        'Я устаю следить одновременно за словами, лицом и тем, куда смотрю.',
        'Заранее смотрю на фотографиях, где вход и место для отдыха.',
        'Предупреди о смене места, как только узнаешь.',
        'Я делюсь подробностями того, что люблю, когда хочу стать ближе.',
      ],
      scenes: [
        'На кухне гудит вытяжка. Я киваю, чтобы не задерживать разговор. В коридоре наконец понимаю, о чём меня спросили.',
        'В приглашении написано «заходи вечером». Я долго перебираю варианты, чтобы не прийти слишком рано. Одно точное время всё упрощает.',
        'Весь день я подбираю выражение лица к разговору. Дома мне хочется молча собрать знакомую модель. Позже я сам предложу чай.',
      ],
      views: [
        [
          'Скучно со мной?',
          'Я смотрю на стол, потому что так лучше слышу твои слова.',
        ],
        [
          'Тебе безразлично, что я расстроен.',
          'Мне важно понять, чего ты хочешь сейчас. Посидеть рядом или помочь с делом?',
        ],
      ],
      accept:
        'Удобный способ слушать, любимая тема и знакомый маршрут могут быть частью хорошей жизни. Потребность в предсказуемости заслуживает уважения.',
      watch:
        'Если после обычных встреч надолго не остаётся сил или из-за перегрузки приходится отказываться от важного, можно обсудить условия и поддержку со специалистом, знакомым с аутизмом у взрослых.',
      step:
        'Перед следующей встречей договоритесь об одном изменении, например о столике подальше от колонок. После встречи сравните, как легко было следить за разговором и сколько сил осталось.',
      quotes: [
        'Я хочу побыть с тобой. Давай выйдем туда, где потише.',
        'Если планы поменяются, напиши, пожалуйста, что останется по-прежнему.',
      ],
      note:
        'На английском. Найдите раздел о сенсорной перегрузке. Какие звуки вам приятны, а какие хотелось бы иметь возможность выключить?',
      reasons: [
        'Как усилия по приспособлению могут оставаться незаметными у взрослых.',
        'В фокус-группе шесть взрослых описали как приятные, так и трудные ощущения. Значение имела возможность влиять на обстановку.',
      ],
    },
    en: {
      intro:
        'Autistic people may experience sound, light, unspoken expectations and changes of plan in very different ways. A conversation that looks effortless can take a lot of work. The kind and amount of support each person needs varies.',
      limit:
        'These questions capture only part of the experience. Developmental history, different settings and effort others might miss all matter.',
      title: 'Next to the coffee grinder',
      example:
        'At a café, Dan asks his friend to repeat a question. Her voice, the cups and the grinder all come through equally clearly. On a bench outside they spend another hour talking about her new job.',
      heard: [
        'You were so sociable yesterday.',
        'Look at me when I’m speaking.',
      ],
      support:
        'You can want company and still find a setting exhausting. It’s fine to look away, ask for clarity and choose a quieter place. You can work out what helps together.',
      facets: [
        'I notice a light buzzing even during a conversation.',
        'A direct request is easier for me to understand.',
        'Keeping track of words, facial expressions and my own gaze wears me out.',
        'I look at photos beforehand to find the entrance and somewhere to rest.',
        'Let me know about a change of venue as soon as you can.',
        'Sharing details about things I love is one way I reach out.',
      ],
      scenes: [
        'The kitchen fan hums. I nod to keep the conversation going. Only in the hallway do I work out what I was asked.',
        'The invitation says “drop by this evening”. I keep running through possible times so I won’t be early. One clear time makes it simple.',
        'All day I work at matching my expression to conversations. At home I want to build a familiar model in silence. Later I’ll suggest tea.',
      ],
      views: [
        [
          'Am I boring you?',
          'I’m looking at the table because I can follow your words better this way.',
        ],
        [
          'You don’t care that I’m upset.',
          'I’d like to know what you need right now. Should I sit with you or help with something?',
        ],
      ],
      accept:
        'Your way of listening, a favourite subject and a familiar route can be part of a good life. A need for predictability deserves respect.',
      watch:
        'If everyday meetings leave you drained for a long time or overload keeps you from things you care about, consider discussing adjustments with someone experienced in adult autism.',
      step:
        'Agree on one change for your next meeting, such as a table away from the speakers. Afterwards, notice how easily you could follow the conversation and how much energy you have left.',
      quotes: [
        'I want to spend time with you. Could we go somewhere quieter?',
        'If our plans change, could you tell me what will stay the same?',
      ],
      note:
        'Look for the discussion of sensory overload. Which sounds do you enjoy and which would you like to be able to switch off?',
      reasons: [
        'How the effort of adapting may go unnoticed in adults.',
        'Six adults in a focus group described pleasant and difficult sensations. Control over the surroundings mattered.',
      ],
    },
    links: [
      [
        'NHS · Signs of autism in adults',
        'https://www.nhs.uk/conditions/autism/signs-in-adults/',
      ],
      [
        'Perception · 2015',
        'https://pubmed.ncbi.nlm.nih.gov/26422904/',
      ],
    ],
  },
  rhythm: {
    book: {
      title: 'Megan Griffith. Welcome to AuDHD',
      url: 'https://us.jkp.com/products/welcome-to-audhd',
    },
    ru: {
      intro:
        'РАССДВГ, или AuDHD, — название для сочетания РАС и СДВГ у одного человека. Иногда привычный распорядок даёт чувство опоры, но повторять его каждый день трудно. В другой ситуации интерес к деталям и желание исследовать новое отлично уживаются.',
      limit:
        'У РАССДВГ нет отдельного балла. Мы не складываем три шкалы. Для оценки сочетания разбирают каждую особенность и её историю отдельно. Одна и та же трудность может иметь несколько объяснений.',
      title: 'Знакомая суббота',
      example:
        'Ира ждёт субботнюю прогулку, но от мысли о том же маршруте скучно. Когда друзья без предупреждения меняют место встречи, ей трудно собраться. Помогает знакомый старт и выбор из двух дорог на месте.',
      heard: [
        'Ты же сам просил разнообразия.',
        'Как можно любить планы и вечно из них выбиваться?',
      ],
      support:
        'Вам может быть важно самому выбирать момент перемен. В один день хочется новых впечатлений, в другой — знакомого порядка, а иногда и того и другого сразу. Вы можете договариваться о каждой части отдельно.',
      facets: [
        'Мне нравится менять занятие, когда понятно, к чему я вернусь.',
        'Мне подходит постоянное время и выбор из пары занятий.',
        'Мне трудно одновременно решить, куда ехать, что брать и когда выходить.',
        'Сохраняю короткий список вещей у двери, даже если маршрут каждый раз новый.',
        'Оставим место встречи прежним, а остальное выберем вместе?',
        'Мне проще быть спонтанным, если можно отказаться от продолжения.',
      ],
      scenes: [
        'Каждую неделю пробую новый рецепт. Мерная чашка всегда стоит слева от плиты. Если не нахожу её, бросаю готовку на середине.',
        'В шумной компании я отвлекаюсь на соседний стол и теряю очередь говорить. На прогулке вдвоём успеваю и слушать, и отвечать.',
        'Я увлекаюсь новым занятием и пропускаю ужин. Напоминание помогает, если в нём есть время закончить текущий кусок работы.',
      ],
      views: [
        [
          'То план нужен, то свобода. Определись.',
          'Хочу заранее знать, когда мы начнём. А занятие давай выберем по настроению.',
        ],
        [
          'Зачем опять меняешь удобную систему?',
          'Начало у меня работает. Попробую поменять только второй шаг.',
        ],
      ],
      accept:
        'Вы можете любить новое и нуждаться в возможности подготовиться. Для такой просьбы не требуется подтверждать диагноз.',
      watch:
        'Если смена планов, переключения и перегрузки регулярно срывают важные дела, полезно разобрать со специалистом несколько разных примеров, в том числе из детства. Расскажите и о том, что уже помогает.',
      step:
        'Вместе выберите одну постоянную часть плана и одну свободную. После встречи проверьте, что помогло больше всего. Возможно, это была возможность заранее узнать об изменениях или право спокойно уйти.',
      quotes: [
        'Давай начнём как обычно, а дальше выберем один из двух вариантов.',
        'Если я увлекусь, предупреди меня за десять минут до выхода. Мне легче, когда есть время закончить.',
      ],
      note:
        'На английском. Начните с бытовых задач, например приготовления ужина. Что хотелось бы оставить привычным, а где нужен выбор?',
      reasons: [
        'Университет Монаша объясняет термин и разные отношения с распорядком.',
        'Экспертный консенсус о том, как учитывать пересечение проявлений и не засчитывать одну трудность дважды.',
        'Интервью с шестью женщинами о сочетании потребностей. Это частные истории, а не универсальная модель.',
      ],
    },
    en: {
      intro:
        'AuDHD is a term people use for being autistic and having ADHD. A familiar routine can feel reassuring and still be hard to repeat each day. At other times a love of detail and an appetite for discovery can work beautifully together.',
      limit:
        'There is no AuDHD score. We do not add these scales together. Assessment explores each pattern and its history separately. A single difficulty can have several explanations.',
      title: 'A familiar Saturday',
      example:
        'Ira looks forward to the Saturday walk but feels bored at the thought of the same route. An unexpected change of meeting point throws her off. A familiar start and two paths to choose from on arrival work well.',
      heard: [
        'You asked for variety!',
        'How can you love plans and keep falling behind?',
      ],
      support:
        'It may matter that you get to choose when things change. Some days you want novelty, some days familiarity, and sometimes both at once. You can agree on the parts separately.',
      facets: [
        'I like switching activities when I know what I’ll return to.',
        'A fixed time with a choice of two activities works for me.',
        'Deciding where to go, what to take and when to leave all at once is hard.',
        'I keep a short packing list by the door, even if the route changes every time.',
        'Could we keep the meeting point and choose the rest together?',
        'Spontaneity feels easier when I can opt out of the next activity.',
      ],
      scenes: [
        'I try a new recipe every week. The measuring cup always sits to the left of the stove. When I can’t find it I give up halfway.',
        'In a noisy group I get distracted by the next table and miss my turn to speak. On a walk for two I can listen and respond.',
        'I get absorbed in something new and miss dinner. A reminder helps if it gives me time to finish the part I’m working on.',
      ],
      views: [
        [
          'A plan or freedom? Make up your mind.',
          'I’d like to know the start time in advance. Let’s choose the activity when we get there.',
        ],
        [
          'Why change a system that works?',
          'The beginning works for me. I’ll try changing just the second step.',
        ],
      ],
      accept: 'You can enjoy new things and need time to prepare. You can ask for that without a diagnosis.',
      watch:
        'If switching, overload or changes keep getting in the way, consider bringing different examples, including ones from childhood, to a professional. Include what already helps.',
      step:
        'Choose one thing to keep fixed and one to leave open. After the meeting, see what helped most. Perhaps it was advance notice, or the option to leave without fuss.',
      quotes: [
        'Let’s start as usual, then choose between two options.',
        'If I get absorbed, let me know ten minutes before we leave. It helps to have time to wrap up.',
      ],
      note:
        'Start with everyday tasks such as making dinner. Which parts would you like to keep familiar, and where would you like a choice?',
      reasons: [
        'Monash University explains the term and different experiences of routine.',
        'Expert consensus on recognising overlap without counting one feature twice.',
        'Six women describe different needs. Their accounts cannot represent everyone.',
      ],
    },
    links: [
      [
        'Monash Lens · AuDHD',
        AUDHD_SOURCE_URL,
      ],
      [
        'BMC Medicine · 2020',
        'https://pmc.ncbi.nlm.nih.gov/articles/PMC7247165/',
      ],
      [
        'Navigating residual diagnostic categories · 2025',
        'https://pubmed.ncbi.nlm.nih.gov/40258189/',
      ],
    ],
  },
  energy: {
    book: {
      title: 'David J. Miklowitz. The Bipolar Disorder Survival Guide',
      url: 'https://www.guilford.com/books/The-Bipolar-Disorder-Survival-Guide/David-Miklowitz/9781462534982/contents',
    },
    ru: {
      intro:
        'При биполярном аффективном расстройстве (БАР) бывают периоды, когда настроение, энергия и активность заметно отличаются от привычных. Во время подъёма человек может почти не нуждаться во сне, говорить быстрее, браться за рискованные дела или стать очень раздражительным. Обычный удачный день сам по себе об этом не говорит.',
      urgent:
        'При признаках мании или тяжёлой депрессии нужна срочная медицинская оценка. При непосредственной опасности для себя или других сразу обратитесь в местную экстренную службу.',
      limit:
        'Баллы BAR дают и ответы об обычных бытовых реакциях. Шкала не устанавливает, были ли у вас эпизоды мании или гипомании, как долго они длились и что происходит сейчас.',
      title: 'Три ночи и новый проект',
      example:
        'Обычно Олег после короткой ночи мечтает выспаться. Теперь несколько ночей спит совсем мало и не чувствует усталости. Он говорит быстрее обычного и собирается потратить все сбережения. Сестра предлагает срочно связаться с врачом и отложить платёж.',
      heard: [
        'Радуйся, столько дел успеваешь!',
        'Ну вот, опять всё бросаешь.',
      ],
      support:
        'Когда сил необычно много, замечание близкого может прозвучать как недоверие. А когда сил мало, особенно больно слышать упрёк. Вы заслуживаете уважения в обоих случаях. Можно всерьёз отнестись к переменам, сохранив право голоса в разговоре о помощи.',
      facets: [
        'Для меня важно, насколько мой темп отличается от обычного.',
        'Мне помогает спокойное описание того, что изменилось со стороны.',
        'Я теряюсь, когда все сразу спорят со мной о моих планах.',
        'Если мой темп резко изменился, я откладываю крупные решения и связываюсь с врачом.',
        'Помоги мне коротко описать врачу, что было со сном и делами.',
        'Хочу заранее договориться, как мы будем говорить о переменах.',
      ],
      scenes: [
        'Раньше после бессонной ночи весь день клонило в сон. На этот раз я почти не сплю, а утром берусь за три новых дела. Звоню врачу.',
        'Я придумываю поездку и хочу сразу купить билеты для всех. Друг замечает, что я говорю гораздо быстрее обычного. Мы откладываем покупку и вместе ищем срочную помощь.',
        'После тяжёлого периода возвращаюсь к работе. Мне помогает, когда коллега уточняет, сколько я могу взять сейчас, без сравнения с самым деятельным днём.',
      ],
      views: [
        [
          'Ты просто наконец собрался.',
          'Меня беспокоит, как мало сна мне стало нужно. Побудь со мной, пока я звоню врачу.',
        ],
        [
          'С тобой невозможно ничего планировать.',
          'Давай обсудим одну ближайшую договорённость. Остальные решения могут подождать.',
        ],
      ],
      accept:
        'Ваша ценность не измеряется количеством сделанного ни на подъёме, ни в период спада. Можно беречь себя и отвечать за последствия решений с поддержкой других людей.',
      watch:
        'Врачу важно знать, когда начались изменения, были ли раньше периоды спада, что происходило со сном, тратами и отношениями. При резких переменах не ждите, пока накопятся записи.',
      step:
        'В спокойное время выберите близкого, которому доверяете. Договоритесь, какие конкретные перемены он может назвать, как предложит помощь и с кем вы свяжетесь. Если есть план, составленный с врачом, опирайтесь на него.',
      quotes: [
        'Скажи, пожалуйста, что именно изменилось по сравнению с моей обычной неделей.',
        'Мне сейчас нужна помощь с обращением к врачу. Можешь побыть рядом, пока я звоню?',
      ],
      note:
        'На английском. Читайте вместе с близким о ранних признаках изменений. Какие наблюдения вам было бы легче услышать без спора?',
      reasons: [
        'ВОЗ о разных эпизодах, поддержке и лечении.',
        'Когда нужна срочная оценка и что обсуждать с врачом.',
        'Обзор ранних проявлений. Наблюдения за повторными эпизодами нельзя использовать как тест для постановки диагноза.',
      ],
    },
    en: {
      intro:
        'Bipolar disorder involves periods when mood, energy and activity differ markedly from a person’s usual pattern. During a high, someone may need much less sleep, talk faster, take unusual risks or feel intensely irritable. A good day alone does not indicate an episode.',
      urgent:
        'Suspected mania or severe depression calls for urgent medical assessment. If there is immediate danger to you or someone else, contact local emergency services now.',
      limit:
        'BAR also draws on everyday reactions. This score cannot tell whether you have experienced mania or hypomania, how long an episode lasted or what is happening now.',
      title: 'Three nights and a new project',
      example:
        'After a short night Oleg usually longs for sleep. Now he’s slept very little for several nights and feels no fatigue. He’s talking faster and about to spend his savings. His sister suggests getting urgent medical help and putting the payment on hold.',
      heard: [
        'Enjoy it, you’re getting so much done!',
        'There you go giving up again.',
      ],
      support:
        'When you have unusual energy, concern can sound like distrust. When energy is low, criticism can be especially painful. You deserve respect in both situations. You can take changes seriously and have a say in how to get help.',
      facets: [
        'What matters to me is how different my pace is from usual.',
        'A calm account of what someone noticed helps me.',
        'I get overwhelmed when everyone argues about my plans at once.',
        'If my pace changes sharply, I put major decisions on hold and contact a doctor.',
        'Help me describe my sleep and activity to the doctor.',
        'I want to agree in advance how we’ll bring up changes.',
      ],
      scenes: [
        'After a sleepless night I used to feel drowsy all day. This time I barely sleep and start three projects in the morning. I call my doctor.',
        'I dream up a trip and want to buy tickets for everyone right away. A friend notices I’m talking much faster than usual. We pause the purchase and seek urgent help together.',
        'I return to work after a hard stretch. It helps when a colleague asks what I can take on now without comparing me to my busiest day.',
      ],
      views: [
        [
          'You’ve finally got yourself together.',
          'I’m concerned about how little sleep I seem to need. Stay with me while I call the doctor.',
        ],
        [
          'It’s impossible to plan anything with you.',
          'Let’s talk about our next commitment. The other decisions can wait.',
        ],
      ],
      accept:
        'Your worth does not depend on how much you get done on high or low days. You can care for yourself and address the consequences of decisions with support.',
      watch:
        'A clinician will want to know when changes began, whether there have been lows and what happened with sleep, spending and relationships. Don’t wait to collect notes if things change sharply.',
      step:
        'At a calm time, choose someone you trust. Agree on changes they might mention, how they can offer help and whom to contact. Use any plan you’ve made with your clinician.',
      quotes: [
        'Please tell me what’s changed compared with my usual week.',
        'I need help reaching a doctor now. Could you stay with me while I call?',
      ],
      note:
        'Read about early changes with someone close. What observations could you hear without getting drawn into a debate?',
      reasons: [
        'WHO on different episodes, support and treatment.',
        'When assessment is urgent and what to discuss with a clinician.',
        'Review of early signs. Observations before recurrent episodes cannot serve as a diagnostic test.',
      ],
    },
    links: [
      [
        'WHO · Bipolar disorder',
        'https://www.who.int/ru/news-room/fact-sheets/detail/bipolar-disorder',
      ],
      [
        'NICE · CG185',
        'https://www.nice.org.uk/guidance/cg185/chapter/recommendations',
      ],
      [
        'Initial and relapse prodromes · 2020',
        'https://pubmed.ncbi.nlm.nih.gov/32093795/',
      ],
    ],
  },
  interest: {
    book: {
      title: 'Dennis Greenberger, Christine A. Padesky. Mind Over Mood',
      url: 'https://www.guilford.com/books/Mind-Over-Mood/Greenberger-Padesky/9781462520428',
    },
    ru: {
      intro:
        'Иногда тяжело даже тогда, когда явной грусти нет. Вместо неё может появиться ощущение, что любимые вещи больше не трогают. При депрессии такое изменение или сниженное настроение обычно держится большую часть дня почти ежедневно не менее двух недель. За поддержкой можно обратиться раньше.',
      urgent:
        'При мыслях о самоубийстве или самоповреждении срочно обратитесь за профессиональной помощью. Если сейчас есть опасность для жизни или вы не можете обеспечить свою безопасность, немедленно свяжитесь с местной экстренной службой и попросите близкого побыть рядом.',
      limit:
        'ДПР (DPR) — обозначение шкалы в этом тесте. В неё попадают и ответы о вине, стыде и разочаровании. Балл не показывает длительность или тяжесть депрессии и не оценивает вашу безопасность.',
      title: 'Любимая пластинка',
      example:
        'Ася ставит пластинку, под которую всегда танцевала. Помнит каждое слово, но музыка больше не радует. Она скучает по этому чувству. Подруга остаётся рядом и не просит выбрать что-нибудь повеселее.',
      heard: [
        'У тебя же всё хорошо.',
        'Просто займись чем-нибудь приятным.',
      ],
      support:
        'Бывает особенно одиноко, когда даже хорошие события проходят будто мимо. Можно ценить приглашение и не чувствовать радости. Вам не нужно изображать хорошее настроение, чтобы заслужить заботу.',
      facets: [
        'Я замечаю, что привычное дело требует больше сил, чем раньше.',
        'Мне легче, когда рядом можно помолчать.',
        'Я устаю объяснять, почему хороший совет пока не помог.',
        'Иногда я уменьшаю задачу до одного посильного движения.',
        'Предложи, пожалуйста, что-то одно, например принести еду.',
        'Мне важны приглашения, даже если сейчас приходится отказываться.',
      ],
      scenes: [
        'Вижу сообщение друга. Хочется ответить тепло, а слов нет. Посылаю короткое «я здесь».',
        'У раковины целая гора посуды. Сейчас хватает сил вымыть одну кружку, чтобы сделать чай. Остальное может подождать.',
        'На прогулке я почти ничего не чувствую. Хорошо, что не пришлось объяснять своё молчание. Прошу друга завтра снова написать.',
      ],
      views: [
        [
          'Ты больше не хочешь со мной видеться.',
          'Я скучаю. Сейчас мне легче выдержать короткий звонок, чем вечер в компании.',
        ],
        [
          'Ты даже не пытаешься.',
          'Сегодня мне трудно начать. Побудь рядом, пока я записываюсь на приём.',
        ],
      ],
      accept:
        'Трудный период не определяет вашу ценность и не доказывает, что так будет всегда. Даже если маленький шаг не принёс облегчения, вы по-прежнему заслуживаете помощи.',
      watch:
        'Если пропадает интерес, трудно заботиться о себе или спад затягивается, обратитесь к врачу. Расскажите, что изменилось и когда. Упомяните и периоды необычного подъёма с уменьшением потребности во сне, если они были.',
      step:
        'Подумайте, что сегодня могло бы немного облегчить быт. Вместо большой цели можно выбрать один шаг, например попросить помочь с ужином. Если сил нет и на это, покажите близкому одну из фраз ниже.',
      quotes: [
        'Я сейчас мало чему радуюсь. Мне важно, что ты рядом, даже если это не видно.',
        'Поможешь мне договориться о приёме? Мне трудно сделать первый звонок в одиночку.',
      ],
      note:
        'Рабочая тетрадь на английском. Если есть силы, посмотрите, как авторы предлагают различать событие и мысль о нём. Что можно сказать себе вместо «я всех подвожу»?',
      reasons: [
        'ВОЗ о потере интереса, длительности симптомов и возможности получить помощь.',
        'Почему при оценке учитывают повседневную жизнь и периоды подъёма.',
        'Личные рассказы об утрате удовольствия. Такое переживание встречается при разных состояниях.',
      ],
    },
    en: {
      intro:
        'You can be struggling even without obvious sadness. Things you love may stop moving you. In depression, low mood or loss of interest usually lasts most of the day, nearly every day, for at least two weeks. You can ask for support sooner.',
      urgent:
        'If you are thinking about suicide or self-harm, seek urgent professional help. If your life is in immediate danger or you cannot stay safe, contact local emergency services now and ask someone you trust to stay with you.',
      limit:
        'DPR is a scale label in this test. Some answers about guilt, shame and disappointment also contribute. The score cannot determine the duration or severity of depression or assess your safety.',
      title: 'A favourite record',
      example:
        'Anna puts on a record she used to dance to. She knows every word, but the music brings no pleasure. She misses the feeling. A friend stays and doesn’t ask her to choose something happier.',
      heard: [
        'But everything’s going so well.',
        'Just do something you enjoy.',
      ],
      support:
        'It can be lonely when even good things seem to pass you by. You can appreciate an invitation and feel no excitement. You deserve care without having to look cheerful.',
      facets: [
        'I notice familiar tasks taking more effort than they used to.',
        'It helps to be quiet with someone.',
        'Explaining why good advice hasn’t helped yet wears me out.',
        'Sometimes I make a task small enough to manage in one movement.',
        'Please offer one specific thing, like bringing a meal.',
        'Invitations matter to me even when I have to say no.',
      ],
      scenes: [
        'A friend texts. I want to send a warm reply but the words won’t come. I send a short “I’m here”.',
        'Dishes fill the sink. I have enough energy to wash one mug for tea. The rest can wait.',
        'On a walk I feel very little, but I’m glad I didn’t have to explain my silence. I ask my friend to text again tomorrow.',
      ],
      views: [
        [
          'You don’t want to see me anymore.',
          'I miss you. Right now a short call feels more manageable than an evening with a group.',
        ],
        [
          'You aren’t even trying.',
          'Getting started is hard today. Stay with me while I make an appointment.',
        ],
      ],
      accept:
        'A hard stretch doesn’t determine your worth or mean things will always feel this way. Even when a small step brings no relief, you still deserve help.',
      watch:
        'If you lose interest, struggle with self-care or feel persistently low, contact a healthcare professional. Describe what changed and when. Mention any unusually energetic periods with less need for sleep too.',
      step:
        'Consider one thing that could make today a little easier, like asking for help with dinner. If even that feels too big, you could show someone a phrase below.',
      quotes: [
        'I’m finding little joy in things. Having you here matters even if it doesn’t show.',
        'Can you help me make an appointment? I’m finding it hard to make the first call alone.',
      ],
      note:
        'If you have the energy, see how this workbook separates events from thoughts about them. What could you say to yourself instead of “I’m letting everyone down”?',
      reasons: [
        'WHO on loss of interest, duration and getting help.',
        'Why clinicians ask about daily life and periods of elevated mood.',
        'Personal accounts of losing pleasure. This experience can occur across different conditions.',
      ],
    },
    links: [
      [
        'WHO · Depression',
        'https://www.who.int/ru/news-room/fact-sheets/detail/depression',
      ],
      [
        'NICE · NG222',
        'https://www.nice.org.uk/guidance/ng222/chapter/Recommendations',
      ],
      [
        'Illuminating a joyless life',
        'https://pubmed.ncbi.nlm.nih.gov/42220170/',
      ],
    ],
  },
}

export function getExperience(theme: Theme, lang: 'ru' | 'en') {
  const chapter = chapters[theme]
  const text = chapter[lang]
  const sources = chapter.links.map(([title, url], i) => ({
    title,
    url: lang === 'en' ? url.replace('who.int/ru/', 'who.int/') : url,
    reason: text.reasons[i],
  }))
  return { ...text, book: lang === 'ru' ? chapter.bookRu ?? chapter.book : chapter.book, sources }
}
