import type { PersonalityTypeCode } from './personality-types'

type GuideEntry = readonly [situation: string, resource: string, difficulty: string]
type GuideArticle = Record<'ru' | 'en', GuideEntry>

/** Примеры вымышлены. Определения шкал берутся из profileSections, как и в отчёте. */
export const SCALE_GUIDE: Record<PersonalityTypeCode, GuideArticle> = {
  PAR: {
    ru: [
      'Коллега пишет короткое сообщение о переносе встречи, и его тон вызывает подозрение.',
      'Внимание к несоответствиям помогает вовремя уточнить, что произошло.',
      'Когда причин пока не видно, предположение о чужом намерении легко принять за факт.',
    ],
    en: [
      'A colleague sends a short message rescheduling a meeting, and the tone raises suspicion.',
      'Picking up on inconsistencies can prompt a timely clarifying question.',
      "With little evidence, an assumption about someone's motives can feel like a fact.",
    ],
  },
  SZD: {
    ru: [
      'После насыщенной встречи человек предпочитает провести вечер один.',
      'Уединение даёт пространство для отдыха и работы в своём темпе.',
      'Если потребность в тишине не проговорена, близкие могут принять её за потерю интереса.',
    ],
    en: [
      'After a busy gathering, someone prefers to spend the evening alone.',
      "Solitude can make room for rest and working at one's own pace.",
      'Without an explanation, others may read a need for quiet as a loss of interest.',
    ],
  },
  SZT: {
    ru: [
      'Во время прогулки человек замечает повторяющиеся детали и связывает их с новой идеей.',
      'Необычные ассоциации могут подсказать неожиданный способ решить задачу.',
      'Найденную связь бывает полезно проверить отдельно, особенно если от неё зависит решение.',
    ],
    en: [
      'On a walk, someone notices recurring details and connects them with a new idea.',
      'Unusual associations can suggest an unexpected solution.',
      'It can help to check a perceived connection separately, especially when a decision depends on it.',
    ],
  },
  ANT: {
    ru: [
      'Группа предлагает рискованный обход процедуры, потому что обычный путь кажется медленным.',
      'Готовность задавать вопросы правилам помогает замечать устаревшие ограничения.',
      'Решение в обход правил может переносить последствия риска на других людей.',
    ],
    en: [
      'A group suggests a risky shortcut because the usual procedure feels slow.',
      'Questioning rules can bring outdated constraints to light.',
      'Taking a shortcut can leave other people bearing the consequences.',
    ],
  },
  BOR: {
    ru: [
      'После отмены встречи разочарование быстро сменяется гневом, а затем желанием восстановить контакт.',
      'Сильная реакция может подсказать, насколько важна связь или договорённость.',
      'На пике чувства трудно отделить то, что случилось, от ожидания отвержения.',
    ],
    en: [
      'When a meeting is canceled, disappointment quickly gives way to anger and then a wish to reconnect.',
      'A strong reaction can signal how much a relationship or agreement matters.',
      'At the height of an emotion, it can be hard to distinguish what happened from the expectation of rejection.',
    ],
  },
  HIS: {
    ru: [
      'За общим ужином рассказчик меняет голос и жесты, замечая реакцию слушателей.',
      'Выразительность помогает сделать историю понятной и вовлекающей.',
      'Ожидание отклика может оставить меньше места более тихим собеседникам.',
    ],
    en: [
      'At dinner, a storyteller varies their voice and gestures as people respond.',
      'Expressiveness can make a story clear and engaging.',
      'Watching for a reaction can leave less room for quieter people to join in.',
    ],
  },
  NAR: {
    ru: [
      'После общего успеха участник рассчитывает, что его вклад отдельно отметят.',
      'Желание признания может побуждать брать ответственность за заметную задачу.',
      'Ожидание особого признания может заслонить вклад остальных.',
    ],
    en: [
      'After a shared success, one participant expects their contribution to be singled out.',
      'Wanting recognition can motivate someone to take responsibility for visible work.',
      "Expecting special recognition can make others' contributions easier to overlook.",
    ],
  },
  AVD: {
    ru: [
      'Человек хочет высказать идею, но молчит из опасения, что коллеги её высмеют.',
      'Чувствительность к оценке помогает замечать ситуации, где участие требует безопасности.',
      'Если отказа избегают заранее, возможность получить спокойный отклик остаётся непроверенной.',
    ],
    en: [
      'Someone wants to share an idea but stays quiet for fear that colleagues will ridicule it.',
      'Sensitivity to judgment can help identify situations where taking part requires a sense of safety.',
      'Avoiding rejection in advance can leave the possibility of a kind response untested.',
    ],
  },
  DEP: {
    ru: [
      'Перед важным выбором человек несколько раз просит близкого подтвердить решение.',
      'Способность обращаться за поддержкой помогает не оставаться наедине с трудным выбором.',
      'Если одобрение становится условием любого шага, собственные предпочтения труднее услышать.',
    ],
    en: [
      'Before an important choice, someone repeatedly asks a loved one to confirm the decision.',
      'Asking for support can make a difficult choice feel less isolating.',
      "If every step requires approval, one's own preferences can be harder to hear.",
    ],
  },
  OBC: {
    ru: [
      'Перед отправкой общего документа человек перепроверяет цифры и порядок разделов.',
      'Тщательная проверка помогает заметить ошибки, от которых зависит работа команды.',
      'При одинаково строгой проверке всех деталей основные сроки могут пострадать.',
    ],
    en: [
      'Before sending a shared document, someone double-checks the numbers and section order.',
      'Careful review can catch mistakes that affect the whole team.',
      'Checking every detail to the same standard may put the main deadline at risk.',
    ],
  },
  BAR: {
    ru: [
      'В один период человек берёт много дел, а позднее то же расписание оказывается тяжёлым.',
      'Записи о нагрузке и самочувствии могут помочь увидеть повторяющийся рисунок.',
      'По одной неделе или по баллу нельзя определить причину смены энергии.',
    ],
    en: [
      'During one period, someone takes on many commitments. Later, the same schedule feels too demanding.',
      'Tracking workload alongside how one feels may reveal a recurring pattern.',
      'A single week or score cannot establish the cause of changing energy levels.',
    ],
  },
  PAG: {
    ru: [
      'Человек соглашается с новым правилом на встрече, но позже выражает недовольство шутками и откладывает дело.',
      'Косвенный сигнал может показать, что человеку трудно или небезопасно возразить прямо.',
      'Окружающие могут не понять, с чем именно связано несогласие.',
    ],
    en: [
      'Someone agrees to a new rule in a meeting, then jokes about it and delays the work.',
      'Indirect resistance can signal that objecting openly feels difficult or unsafe.',
      'Others may miss what the disagreement is actually about.',
    ],
  },
  DPR: {
    ru: [
      'Дела, которые обычно радовали, некоторое время кажутся неинтересными, а обычная ошибка вызывает долгие упрёки себе.',
      'Наблюдения за тем, когда интерес возвращается, помогают описать перемены в самочувствии.',
      'Выраженность состояния может меняться. По одной серии ответов нельзя судить о причине или поставить диагноз.',
    ],
    en: [
      'Activities that usually feel rewarding lose their appeal for a while, and an ordinary mistake prompts lingering self-criticism.',
      'Noticing when interest returns can help describe changes in how someone feels.',
      'The state can vary over time. One set of answers cannot establish the cause or a diagnosis.',
    ],
  },
  MAC: {
    ru: [
      'Перед обсуждением бюджета участник старается предугадать реакцию каждого и выбирает, кому какую часть плана показать.',
      'Предвидение реакций может помочь подготовить понятное обсуждение.',
      'Если значимые сведения раскрываются выборочно, другим труднее принять самостоятельное решение.',
    ],
    en: [
      "Before a budget meeting, someone anticipates each person's reaction and decides which parts of the plan to show them.",
      'Anticipating reactions can help prepare a clearer discussion.',
      'Sharing important information selectively can make it harder for others to decide independently.',
    ],
  },
  HUM: {
    ru: [
      'На встрече новичка перебивают, и один из участников предлагает дать ему закончить мысль.',
      'Внимание к достоинству собеседника помогает сделать обсуждение доступнее для всех.',
      'Поддержку лучше уточнить: человек может хотеть высказаться сам или предпочитать помощь позже.',
    ],
    en: [
      'A newcomer gets interrupted in a meeting, and someone suggests letting them finish.',
      "Noticing another person's dignity can make discussion more inclusive.",
      'It can help to check what support the person wants before stepping in.',
    ],
  },
  KAN: {
    ru: [
      'Человек считает, что его решение лучше, но даёт другому время выбрать самостоятельно.',
      'Уважение к самостоятельному выбору помогает сохранять доверие при несогласии.',
      'Следование одному принципу может потребовать трудного выбора, если он вступает в конфликт с другой обязанностью.',
    ],
    en: [
      'Someone believes their solution is better but gives the other person time to decide.',
      'Respecting independent choice can sustain trust during disagreement.',
      'Sticking to one principle may require a hard choice when it conflicts with another responsibility.',
    ],
  },
  FAI: {
    ru: [
      'Знакомый опаздывает, и первое предположение состоит в том, что его что-то задержало.',
      'Готовность допустить добрые намерения облегчает сотрудничество в неопределённости.',
      'Доверие требует пересмотра, если обещания регулярно нарушаются и договорённости не выполняются.',
    ],
    en: [
      'An acquaintance is late, and the first assumption is that something held them up.',
      'Allowing for good intentions can make cooperation easier when facts are incomplete.',
      'Trust may need to be reconsidered if commitments are repeatedly broken.',
    ],
  },
  SAD: {
    ru: [
      'В игре один участник продолжает шутки над проигравшим, хотя тот просит остановиться.',
      'Этот пример помогает заметить, в какой момент удовольствие от соперничества связывается с чужим дискомфортом.',
      'Продолжение шутки после явной просьбы остановиться может причинить вред и разрушить доверие.',
    ],
    en: [
      'During a game, a participant keeps making jokes about the loser after being asked to stop.',
      "This example helps identify when enjoyment of competition shifts toward enjoyment of another person's discomfort.",
      'Continuing after a clear request to stop can cause harm and undermine trust.',
    ],
  },
  MAS: {
    ru: [
      'Даже сильно устав, человек соглашается взять чужую смену и не говорит о своей нагрузке.',
      'Готовность выдержать временное неудобство помогает поддержать человека или закончить важное дело.',
      'Когда свои потребности регулярно откладываются и об этом никто не знает, нагрузку трудно распределить справедливо.',
    ],
    en: [
      "Already tired, someone agrees to cover another person's shift without mentioning their workload.",
      'Taking on a temporary inconvenience can support someone else or help finish important work.',
      'When needs are repeatedly set aside without being voiced, sharing the load fairly becomes harder.',
    ],
  },
  ASD: {
    ru: [
      'В шумном кафе человеку трудно следить за разговором, а в тихом месте это получается легче.',
      'Сравнение разных условий может помочь найти удобный формат общения.',
      'Одна реакция на шум не объясняет весь опыт человека и не даёт диагностического вывода.',
    ],
    en: [
      'In a noisy café someone finds conversation hard to follow, while a quieter setting is easier.',
      'Comparing settings can help identify a more comfortable way to talk.',
      "One response to noise cannot explain a person's broader experience or establish a diagnosis.",
    ],
  },
  DIR: {
    ru: [
      'Вместо неопределённого согласия человек сразу сообщает, какая часть предложения его не устраивает.',
      'Ясный ответ позволяет обсуждать конкретное разногласие и договариваться.',
      'Прямота без учёта времени и тона может затруднить разговор даже при точной формулировке.',
    ],
    en: [
      'Instead of giving a vague yes, someone says which part of the proposal concerns them.',
      'A clear answer makes it possible to discuss the specific disagreement.',
      'Directness without attention to timing and tone can make even a precise message harder to hear.',
    ],
  },
  ALX: {
    ru: [
      'После разговора человек замечает напряжение в плечах, но не может сказать, сердится он или тревожится.',
      'Описание ощущений и событий даёт отправную точку, когда слова для чувства пока не нашлись.',
      'Другие могут неверно понять молчание, если им не сообщить, что реакцию ещё трудно назвать.',
    ],
    en: [
      'After a conversation, someone notices tight shoulders but cannot tell whether they feel angry or worried.',
      'Describing sensations and events offers a starting point when words for the feeling are hard to find.',
      'Others may misread silence unless they know the feeling is still difficult to name.',
    ],
  },
  INA: {
    ru: [
      'При сборе нужных для встречи документов человек отвлекается на сообщения и оставляет один документ дома.',
      'Внешний список помогает держать шаги перед глазами и видеть, какая поддержка работает.',
      'По одному эпизоду нельзя определить причину трудностей с вниманием.',
    ],
    en: [
      'While gathering papers for a meeting, someone gets distracted by messages and leaves one document at home.',
      'A visible checklist can keep steps in view and show which support helps.',
      'A single episode cannot identify the cause of difficulties with attention.',
    ],
  },
  HYI: {
    ru: [
      'Во время долгого ожидания человек часто встаёт и начинает говорить раньше, чем собеседник закончил.',
      'Заранее согласованная возможность сделать паузу или немного подвигаться может облегчить ожидание.',
      'Частые перебивания могут мешать понять мысль собеседника независимо от причины.',
    ],
    en: [
      'During a long wait, someone often gets up and starts speaking before the other person has finished.',
      'An agreed chance to take a break or move around may make waiting easier.',
      "Frequent interruptions can make it harder to follow another person's point, whatever the cause.",
    ],
  },
  AAX: {
    ru: [
      'Близкий задерживается с ответом, и в отношениях, где обычно безопасно, это вызывает опасение, что связь под угрозой.',
      'Тревога помогает заметить, когда хочется уточнить взаимные ожидания и получить поддержку.',
      'Задержка сама по себе не сообщает, что изменилось в отношениях.',
    ],
    en: [
      'A delayed reply in an otherwise safe, close relationship raises fears that the bond is at risk.',
      'Worry can signal a wish to clarify expectations or ask for support.',
      'The delay alone cannot tell someone what has changed in the relationship.',
    ],
  },
  AAV: {
    ru: [
      'Поддержка близкого желанна, но после особенно откровенного разговора человеку хочется надолго перестать делиться переживаниями.',
      'Временная пауза может дать время осмыслить разговор и выбрать удобный темп сближения.',
      'Если отдаление остаётся без объяснения, другому трудно понять, как уважить дистанцию и сохранить связь.',
    ],
    en: [
      'Support from a loved one is welcome, but after an unusually candid conversation someone wants to stop sharing for a while.',
      'A temporary pause can give someone time to process the conversation and choose a comfortable pace.',
      'Without an explanation, the other person may struggle to respect the distance and maintain connection.',
    ],
  },
  HON: {
    ru: [
      'В общей покупке появилась скидка, о которой знает только один участник, и он сообщает о ней всей группе.',
      'Открытое распределение выгоды позволяет участникам проверить, что договорённость соблюдена.',
      'На решение могут влиять неравные возможности и давление. Один ответ не даёт оценки нравственной ценности.',
    ],
    en: [
      'Only one person knows about a discount on a shared purchase, and they tell the whole group.',
      'Making the benefit visible lets participants confirm that the agreement was honored.',
      "Unequal opportunities and pressure can affect choices. One answer cannot determine a person's moral worth.",
    ],
  },
}
