import type { PersonalityTypeCode } from './personality-types'

/** Обе черты принадлежат одному человеку. Порядок баллов не меняет смысл пары. */
type Reading = readonly [strength: string, risk: string, action: string]
interface TraitPair {
  codes: readonly [PersonalityTypeCode, PersonalityTypeCode]
  ru: Reading
  en: Reading
}

const pairs: TraitPair[] = [
  {
    codes: ['PAR', 'SZD'],
    ru: [
      'Вы сами проверяете, кому доверить важное дело.',
      'Пока вы ищете подвох в одиночку, никто не знает, что нужна помощь.',
      'Поручите коллеге один обратимый шаг и договоритесь, как сверите результат.',
    ],
    en: [
      'You check for yourself who can handle an important task.',
      'While you look for a catch on your own, nobody knows you need help.',
      'Delegate one reversible step and agree on how to check it together.',
    ],
  },
  {
    codes: ['PAR', 'SZT'],
    ru: [
      'Вы замечаете, что две странные детали могут быть связаны.',
      'Случайное совпадение легко принять за чей-то замысел.',
      'Запишите одно объяснение, в котором совпадение случайно. Как его проверить?',
    ],
    en: [
      'You notice when two unusual details might be connected.',
      'A coincidence can start to look like someone’s plan.',
      'Write down one explanation that involves chance. How could you check it?',
    ],
  },
  {
    codes: ['PAR', 'ANT'],
    ru: [
      'Вы замечаете, кому выгодно неудобное правило, и готовы его оспорить.',
      'Спор о намерениях может заслонить саму проблему.',
      'Спросите, какую задачу решает правило, и предложите другой способ её решить.',
    ],
    en: [
      'You spot who benefits from an awkward rule and question it.',
      'A debate about motives can obscure the practical problem.',
      'Ask what the rule is meant to achieve and suggest another way to get there.',
    ],
  },
  {
    codes: ['PAR', 'BOR'],
    ru: [
      'Вы быстро замечаете перемену тона в важном разговоре.',
      'Тревога может превратить короткий ответ в знак отвержения.',
      'Назовите про себя чувство, затем спросите, правильно ли поняли собеседника.',
    ],
    en: [
      'You pick up on a change of tone in a conversation that matters.',
      'Worry can make a brief reply feel like rejection.',
      'Name the feeling to yourself, then ask if you understood the other person correctly.',
    ],
  },
  {
    codes: ['PAR', 'HIS'],
    ru: [
      'Вы замечаете риск и умеете привлечь к нему внимание.',
      'Яркий рассказ может придать догадке вес факта.',
      'Начните с того, что видели сами. Затем отдельно скажите, чего опасаетесь.',
    ],
    en: [
      'You spot risks and know how to draw attention to them.',
      'A vivid account can make a hunch sound like a fact.',
      'Start with what you saw first-hand. Then describe what worries you.',
    ],
  },
  {
    codes: ['PAR', 'NAR'],
    ru: [
      'Вы готовы защищать идею, если её неверно поняли.',
      'Уточняющий вопрос может прозвучать как попытка вас задеть.',
      'Перед тем как возразить, попросите привести пример слабого места в идее.',
    ],
    en: [
      'You will defend an idea when you think it has been misunderstood.',
      'A clarifying question can sound like a personal dig.',
      'Before responding, ask for an example of where the idea might fall short.',
    ],
  },
  {
    codes: ['PAR', 'AVD'],
    ru: [
      'Вы заранее замечаете, где разговор может пойти трудно.',
      'В ожидании критики можно так и не задать важный вопрос.',
      'Начните с короткого уточнения одного факта в удобном для вас канале.',
    ],
    en: [
      'You anticipate where a conversation might get difficult.',
      'Expecting criticism can keep you from asking an important question.',
      'Choose a channel you feel comfortable with and ask about a single fact.',
    ],
  },
  {
    codes: ['PAR', 'DEP'],
    ru: [
      'Вы сверяете свои сомнения с теми, кому доверяете.',
      'Если близкий тоже встревожен, вы можете усилить тревогу друг друга.',
      'Сначала запишите свою версию, затем спросите близкого, что он заметил сам.',
    ],
    en: [
      'You check your doubts with someone you trust.',
      'If they are worried too, you may amplify each other’s fears.',
      'Write down your own view first, then ask what they noticed independently.',
    ],
  },
  {
    codes: ['PAR', 'OBC'],
    ru: [
      'Вы замечаете риск и находите деталь, от которой всё зависит. Например, сверяете срок в письме с датой в договоре.',
      'Даже когда даты совпали, хочется перечитать всю переписку. Вечер уходит на ещё одну проверку.',
      'До проверки решите, какой риск вы хотите исключить. Если даты совпали, закройте переписку и отправьте договор.',
    ],
    en: [
      'You spot a risk and find the detail that matters, like a deadline in an email that needs checking against a contract.',
      'Even when the dates match, you may feel drawn to reread the entire thread. Another check takes up your evening.',
      'Decide which risk you need to rule out before you start. If the dates match, close the thread and send the contract.',
    ],
  },
  {
    codes: ['SZD', 'SZT'],
    ru: [
      'Наедине с собой вы находите неожиданные связи между идеями.',
      'Другим бывает трудно восстановить ваш ход мысли по одному выводу.',
      'Перед обсуждением нарисуйте путь от исходного наблюдения к идее в три шага.',
    ],
    en: [
      'Working alone gives you room to connect unlikely ideas.',
      'Others may struggle to follow your reasoning if they only hear the conclusion.',
      'Sketch three steps from your first observation to your idea before the discussion.',
    ],
  },
  {
    codes: ['SZD', 'ANT'],
    ru: [
      'Вы можете проверить привычный порядок без оглядки на большинство.',
      'Если менять его в одиночку, легко пропустить зависимость от чужой работы.',
      'Перед экспериментом узнайте, кто использует результат вашего шага.',
    ],
    en: [
      'You can question a routine even when everyone else accepts it.',
      'Changing it alone can hide how much other people depend on it.',
      'Find out who uses the output of your step before experimenting.',
    ],
  },
  {
    codes: ['SZD', 'BOR'],
    ru: [
      'Время наедине помогает вам разобраться в сильных чувствах.',
      'Уход из разговора без объяснения может встревожить близкого.',
      'Скажите, сколько времени вам нужно и когда вы вернётесь к теме.',
    ],
    en: [
      'Time alone can help you make sense of intense feelings.',
      'Leaving a conversation without explanation may worry someone close to you.',
      'Say how much time you need and when you can return to the subject.',
    ],
  },
  {
    codes: ['SZD', 'HIS'],
    ru: [
      'Вы умеете ярко выступить и восстановиться в тишине.',
      'После выступления окружающие могут ждать общения, когда силы уже кончились.',
      'Заранее оставьте между выступлением и следующей встречей время наедине.',
    ],
    en: [
      'You can give a lively presentation and recharge in quiet afterwards.',
      'People may want to chat just as your energy runs out.',
      'Reserve a quiet interval between your presentation and your next meeting.',
    ],
  },
  {
    codes: ['SZD', 'NAR'],
    ru: [
      'Вы способны долго самостоятельно развивать собственную идею.',
      'К моменту первого отзыва менять замысел уже бывает дорого.',
      'Покажите черновик одному человеку, пока в нём легко что-то поменять.',
    ],
    en: [
      'You can develop your own idea independently over time.',
      'By the first round of feedback, changing direction may be costly.',
      'Show someone a draft while it is still easy to change.',
    ],
  },
  {
    codes: ['SZD', 'AVD'],
    ru: [
      'Вы даёте себе время обдумать обратную связь.',
      'Пауза перед ответом может затянуться из опасения новой критики.',
      'Подтвердите получение отзыва и назовите срок, когда сможете его обсудить.',
    ],
    en: [
      'You give yourself time to think through feedback.',
      'Fear of further criticism may stretch a useful pause into a long silence.',
      'Acknowledge the feedback and suggest a time to discuss it.',
    ],
  },
  {
    codes: ['SZD', 'DEP'],
    ru: [
      'Вы цените и личное пространство, и мнение нескольких близких людей.',
      'Можно надолго замолчать и при этом ждать, что близкий догадается о нужной поддержке.',
      'Сформулируйте одну просьбу и скажите, какую часть хотите решить сами.',
    ],
    en: [
      'You value both personal space and advice from a trusted few.',
      'You may go quiet while hoping someone will guess what help you need.',
      'Make one specific request and say which part you want to handle yourself.',
    ],
  },
  {
    codes: ['SZD', 'OBC'],
    ru: [
      'В тишине вы можете тщательно проверить сложную работу.',
      'Долгая самостоятельная доработка может отложить нужную сверку с командой.',
      'Назначьте промежуточный показ до того, как начнёте шлифовать детали.',
    ],
    en: [
      'Quiet time helps you review complex work carefully.',
      'Long stretches of solo refinement can delay an important check with the team.',
      'Schedule a midpoint review before you start polishing the details.',
    ],
  },
  {
    codes: ['SZT', 'ANT'],
    ru: [
      'Вы видите необычный выход и готовы поставить привычный способ под вопрос.',
      'За азартом эксперимента легко забыть, кого затронут перемены.',
      'Испытайте идею на одном примере с согласия тех, кого это касается.',
    ],
    en: [
      'You see an unusual solution and question the usual approach.',
      'The excitement of a trial can obscure who will be affected.',
      'Try the idea on one case with the agreement of those involved.',
    ],
  },
  {
    codes: ['SZT', 'BOR'],
    ru: [
      'Вы находите точный образ для чувства, которое трудно выразить.',
      'В момент волнения яркая ассоциация может показаться предсказанием.',
      'Опишите, что происходит сейчас, без сравнений и прогнозов.',
    ],
    en: [
      'You find images for feelings that are hard to express.',
      'When emotions run high, a vivid association can feel like a prediction.',
      'Describe what is happening now without comparisons or predictions.',
    ],
  },
  {
    codes: ['SZT', 'HIS'],
    ru: [
      'Вы превращаете неожиданную связь в запоминающуюся историю.',
      'Слушатели могут запомнить образ и потерять саму мысль.',
      'Завершите историю одним предложением о том, что предлагаете сделать.',
    ],
    en: [
      'You turn surprising connections into memorable stories.',
      'Listeners may remember the image and miss the point.',
      'End your story with one sentence about what you propose to do.',
    ],
  },
  {
    codes: ['SZT', 'NAR'],
    ru: [
      'Вы можете отстоять свежую идею, даже когда её пока мало кто понимает.',
      'Увлечённость красивым объяснением порой мешает заметить исключение.',
      'Найдите пример, который ваша идея пока не объясняет.',
    ],
    en: [
      'You can stand up for a novel idea before others grasp it.',
      'An elegant explanation can make an exception easy to miss.',
      'Look for one example your idea cannot explain yet.',
    ],
  },
  {
    codes: ['SZT', 'AVD'],
    ru: [
      'Вы замечаете необычные варианты и тонко чувствуете реакцию аудитории.',
      'Из страха показаться странным можно оставить полезную идею при себе.',
      'Предложите идею как вопрос одному доброжелательному слушателю.',
    ],
    en: [
      'You see unusual possibilities and sense how an audience responds.',
      'Fear of sounding odd can keep a useful idea to yourself.',
      'Try putting the idea as a question to one receptive listener.',
    ],
  },
  {
    codes: ['SZT', 'DEP'],
    ru: [
      'Обсуждая догадку с близким, вы находите неожиданный ракурс.',
      'Чужая уверенность может придать догадке лишний вес.',
      'Вместе найдите один факт, который можно проверить независимо от ваших мнений.',
    ],
    en: [
      'Talking through a hunch with someone close can reveal a fresh angle.',
      'Their confidence can give your hunch more weight than it deserves.',
      'Together, identify one fact you can check independently of either opinion.',
    ],
  },
  {
    codes: ['SZT', 'OBC'],
    ru: [
      'Вы замечаете закономерность и терпеливо проверяете детали.',
      'В поисках полной картины легко увязнуть в случайных совпадениях.',
      'Выберите один признак, по которому можно будет отказаться от гипотезы.',
    ],
    en: [
      'You spot a pattern and patiently check the details.',
      'Trying to complete the picture can draw you into chasing coincidences.',
      'Pick one observation that would make you drop the hypothesis.',
    ],
  },
  {
    codes: ['ANT', 'BOR'],
    ru: [
      'Вы быстро реагируете, когда правило кажется несправедливым.',
      'На пике возмущения можно принять решение, которое трудно отменить.',
      'Сначала запишите возражение. Вернитесь к нему перед отправкой.',
    ],
    en: [
      'You react quickly when a rule feels unfair.',
      'Acting at the height of anger can lead to a hard-to-reverse decision.',
      'Write your objection down first and revisit it before sending it.',
    ],
  },
  {
    codes: ['ANT', 'HIS'],
    ru: [
      'Вы умеете вслух поставить вопрос, о котором другие молчали.',
      'Публичный вызов может заставить собеседника защищаться.',
      'Сначала обсудите спорное правило с его автором наедине.',
    ],
    en: [
      'You can voice a question others have kept to themselves.',
      'A public challenge can put someone on the defensive.',
      'Discuss the disputed rule privately with its author first.',
    ],
  },
  {
    codes: ['ANT', 'NAR'],
    ru: [
      'Вы готовы взять на себя инициативу и изменить устаревший порядок.',
      'Личная уверенность может скрыть цену решения для остальных.',
      'Спросите того, кому придётся выполнять решение, что для него изменится.',
    ],
    en: [
      'You take the lead in changing an outdated routine.',
      'Personal conviction may obscure what a change costs others.',
      'Ask someone who will implement the decision how it affects them.',
    ],
  },
  {
    codes: ['ANT', 'AVD'],
    ru: [
      'Вы замечаете слабое место в правиле и заранее продумываете возражения.',
      'Можно молча обойти правило, опасаясь открытого несогласия.',
      'Уточните, при каких условиях допустимо исключение, до того как действовать.',
    ],
    en: [
      'You see flaws in rules and anticipate objections.',
      'Fear of disagreement can lead to silently working around a rule.',
      'Ask when an exception is possible before you act.',
    ],
  },
  {
    codes: ['ANT', 'DEP'],
    ru: [
      'С поддержкой близких вам легче оспорить неудобное требование.',
      'Ради одобрения группы можно пойти против собственного решения.',
      'Спросите себя, сделали бы вы то же самое без зрителей.',
    ],
    en: [
      'Support from people close to you makes it easier to challenge a demand.',
      'Seeking group approval can pull you away from your own decision.',
      'Ask if you would make the same choice with nobody watching.',
    ],
  },
  {
    codes: ['ANT', 'OBC'],
    ru: [
      'Вы замечаете лишний шаг в инструкции и можете предложить точную замену.',
      'Отвергнув жёсткое правило, легко придумать ещё более сложное.',
      'Проверьте на одном деле, действительно ли новый порядок экономит время.',
    ],
    en: [
      'You spot unnecessary steps and can suggest a precise alternative.',
      'Replacing a rigid rule can produce an even more complex one.',
      'Time one task to see if your new process actually saves time.',
    ],
  },
  {
    codes: ['BOR', 'HIS'],
    ru: [
      'Вы живо выражаете чувства и помогаете другим заговорить о своих.',
      'В разгар разговора сила эмоций может заслонить просьбу.',
      'Попробуйте сказать одной фразой, чего вы сейчас хотите от собеседника.',
    ],
    en: [
      'You express feelings vividly and help others open up.',
      'In a heated conversation the intensity can obscure your request.',
      'Say in one sentence what you would like the other person to do.',
    ],
  },
  {
    codes: ['BOR', 'NAR'],
    ru: [
      'Личная вовлечённость помогает вам вдохновить людей на общее дело.',
      'Критика дорогой идеи может задеть сильнее, чем ожидалось.',
      'Перед ответом отделите оценку одного решения от оценки себя.',
    ],
    en: [
      'Personal investment helps you inspire others to join a project.',
      'Criticism of an idea you care about may sting more than expected.',
      'Before replying, separate feedback on one choice from your view of yourself.',
    ],
  },
  {
    codes: ['BOR', 'AVD'],
    ru: [
      'Вы быстро замечаете, когда разговор становится болезненным.',
      'Ожидание отказа может заставить уйти до того, как вы услышите ответ.',
      'Дайте собеседнику закончить и уточните, о чём именно он говорит.',
    ],
    en: [
      'You quickly sense when a conversation starts to hurt.',
      'Fear of rejection may make you withdraw before you hear the answer.',
      'Let the other person finish and check exactly what they mean.',
    ],
  },
  {
    codes: ['BOR', 'DEP'],
    ru: [
      'Вы умеете искать поддержку, когда чувства переполняют.',
      'Если близкий занят, ожидание ответа может усилить беспокойство.',
      'Обозначьте, когда хотите поговорить, и выберите одно дело на время ожидания.',
    ],
    en: [
      'You can ask for support when feelings run high.',
      'Waiting for a busy loved one to respond can make worry grow.',
      'Suggest a time to talk and choose one activity for the wait.',
    ],
  },
  {
    codes: ['BOR', 'OBC'],
    ru: [
      'В напряжённый момент понятный план помогает собраться.',
      'Лишние проверки могут стать способом отложить трудный разговор.',
      'Выберите один необходимый пункт подготовки и назначьте время разговора.',
    ],
    en: [
      'A clear plan helps you steady yourself in a tense moment.',
      'Extra checks can become a way of postponing a difficult conversation.',
      'Choose one essential preparation step and set a time for the conversation.',
    ],
  },
  {
    codes: ['HIS', 'NAR'],
    ru: [
      'Вы умеете увлечь аудиторию идеей, в которую верите.',
      'Удачная подача может оставить мало места чужим предложениям.',
      'После презентации дайте слово тому, кто видит задачу иначе.',
    ],
    en: [
      'You can get an audience excited about an idea you believe in.',
      'A compelling pitch can leave little room for other proposals.',
      'After your pitch, invite someone with a different perspective to speak.',
    ],
  },
  {
    codes: ['HIS', 'AVD'],
    ru: [
      'Вы чувствуете настроение аудитории и меняете подачу по ходу разговора.',
      'Одна хмурая реакция может сбить вас с мысли.',
      'Выберите главную мысль заранее и вернитесь к ней, если отвлеклись.',
    ],
    en: [
      'You read a room and adjust your delivery as you speak.',
      'One frown can make you lose your train of thought.',
      'Choose your main point in advance and return to it if distracted.',
    ],
  },
  {
    codes: ['HIS', 'DEP'],
    ru: [
      'Вы открыто показываете, что цените участие близких.',
      'Желание получить отклик может вытеснить интерес к их переживаниям.',
      'Рассказав о своём дне, задайте вопрос и выслушайте ответ до конца.',
    ],
    en: [
      'You openly show appreciation for the people close to you.',
      'Wanting a response may crowd out curiosity about their experience.',
      'After sharing your day, ask about theirs and hear the answer through.',
    ],
  },
  {
    codes: ['HIS', 'OBC'],
    ru: [
      'Вы можете сделать сложное объяснение точным и увлекательным.',
      'В погоне за идеальной подачей можно потратить вечер на один слайд.',
      'Один раз проговорите ключевой пример вслух и остановитесь, если он понятен.',
    ],
    en: [
      'You make complex explanations both precise and engaging.',
      'Perfecting the delivery can cost an evening on a single slide.',
      'Rehearse the key example aloud once and stop if it comes across clearly.',
    ],
  },
  {
    codes: ['NAR', 'AVD'],
    ru: [
      'Вы ставите высокую цель и замечаете, как другие принимают вашу работу.',
      'Страх получить неодобрение может надолго задержать первый показ.',
      'Попросите отзыв об одной части работы, которую готовы пересмотреть.',
    ],
    en: [
      'You set ambitious goals and notice how your work is received.',
      'Fear of disapproval may delay showing your work for the first time.',
      'Ask for feedback on one part you are willing to revise.',
    ],
  },
  {
    codes: ['NAR', 'DEP'],
    ru: [
      'Вы умеете собрать вокруг своей идеи людей, чьё мнение цените.',
      'Если близкие сомневаются, становится труднее доверять своему решению.',
      'Назовите, за что отвечаете сами и по какому вопросу хотите совета.',
    ],
    en: [
      'You bring people whose views you value together around your idea.',
      'When they have doubts, it may be harder to trust your own judgement.',
      'Say which decision is yours and where you would welcome advice.',
    ],
  },
  {
    codes: ['NAR', 'OBC'],
    ru: [
      'Вы задаёте высокую планку и внимательно следите за качеством.',
      'Чужой способ работы может казаться ошибкой только потому, что он другой.',
      'Согласуйте критерий результата и оставьте исполнителю выбор способа.',
    ],
    en: [
      'You set high standards and keep a close eye on quality.',
      'A different way of working can look like a mistake simply because it is unfamiliar.',
      'Agree on a standard and let the person doing the work choose the method.',
    ],
  },
  {
    codes: ['AVD', 'DEP'],
    ru: [
      'С надёжной поддержкой вам легче сделать трудный первый шаг.',
      'Ожидание одобрения может остановить даже небольшой самостоятельный выбор.',
      'Примите одно обратимое решение самостоятельно и расскажите о нём после.',
    ],
    en: [
      'Reliable support helps you take a difficult first step.',
      'Waiting for approval can stall even a small independent choice.',
      'Make one reversible choice on your own and share it afterwards.',
    ],
  },
  {
    codes: ['AVD', 'OBC'],
    ru: [
      'Ожидая вопросов, вы тщательно готовите работу к показу.',
      'Страх критики может заставлять снова и снова править уже готовый текст.',
      'Назначьте время отправки и оставьте одну проверку по короткому списку.',
    ],
    en: [
      'Anticipating questions helps you prepare thoroughly for a review.',
      'Fear of criticism can keep you editing a finished draft.',
      'Set a send time and allow one check against a short list.',
    ],
  },
  {
    codes: ['DEP', 'OBC'],
    ru: [
      'Вы уточняете ожидания других и аккуратно выполняете договорённости.',
      'В поисках подтверждения легко согласовывать каждую мелочь.',
      'Заранее обсудите, какие два решения вы сможете принять без согласования.',
    ],
    en: [
      'You clarify expectations and take care to honour agreements.',
      'Seeking reassurance can turn every detail into a request for approval.',
      'Agree in advance on two decisions you can make independently.',
    ],
  },
]

export function getTraitPair(first: PersonalityTypeCode, second: PersonalityTypeCode, locale: string) {
  if (first === second) { return undefined }
  return pairs.find(({ codes }) => codes.includes(first) && codes.includes(second))?.[locale === 'ru' ? 'ru' : 'en']
}
