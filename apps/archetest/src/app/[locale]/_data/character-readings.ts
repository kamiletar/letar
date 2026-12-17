import type { PersonalityTypeCode } from './personality-types'

export const LIFE_AREAS = ['love', 'work', 'friends', 'conflict', 'stress', 'growth'] as const
export interface Reading {
  portrait: string
  motto: string
  strengths: readonly [string, string, string]
  balance: readonly [string, string, string]
  actions: readonly [string, string, string, string, string, string]
  observer: string
  observe: string
}
const readings: Partial<Record<PersonalityTypeCode, Record<'ru' | 'en', Reading>>> = {
  PAR: {
    ru: {
      portrait:
        'Вам может быть важно сначала понять, на кого и на что можно рассчитывать. Это помогает вовремя заметить расхождение в договорённостях. Труднее бывает там, где информации мало и приходится гадать о чужих намерениях.',
      motto: 'Замечаю детали. Проверяю важное. Берегу доверие.',
      strengths: ['Наблюдательность', 'Осмотрительность', 'Защита границ'],
      balance: [
        'Согласиться, не уточнив условия',
        'Проверить важное и договориться',
        'Искать скрытый смысл в каждом слове',
      ],
      actions: [
        'Уточните у близкого, о чём он думал, прежде чем объяснять его молчание.',
        'Перед стартом проекта запишите, кто принимает окончательное решение.',
        'Если друг отменил встречу, спросите, когда будет удобно увидеться.',
        'Разделите то, что услышали, и то, что предположили. Проверьте предположение вопросом.',
        'Назовите один факт, который действительно нужно выяснить сейчас.',
        'Вспомните случай, когда сомнения помогли, и другой, когда они оказались лишними.',
      ],
      observer: 'проверяет договорённости, если что-то вызывает сомнения',
      observe: 'проверяете договорённости, если что-то вызывает сомнения',
    },
    en: {
      portrait:
        'You may prefer to know what you can rely on before you commit. That can help you spot discrepancies early. It can be harder when information is scarce and you find yourself guessing at intentions.',
      motto: 'I notice details. I check what matters. I value trust.',
      strengths: ['Observation', 'Caution', 'Clear boundaries'],
      balance: [
        'Agreeing without checking',
        'Checking what matters and agreeing',
        'Reading hidden motives into every word',
      ],
      actions: [
        'Ask what was on their mind before interpreting silence.',
        'Agree on who makes the final decision before a project starts.',
        'When a friend cancels, ask when they would like to meet.',
        'Separate what you heard from what you inferred. Ask about the inference.',
        'Name one fact you really need to establish now.',
        'Recall a time when doubt was useful and another when it got in the way.',
      ],
      observer: 'check agreements when something seems uncertain',
      observe: 'check agreements when something seems uncertain',
    },
  },
  SZD: {
    ru: {
      portrait:
        'Возможно, вам проще найти решение в тишине. Самостоятельность даёт время разобраться в задаче своим способом. Другим при этом бывает трудно понять, когда вы готовы впустить их в разговор.',
      motto: 'Ценю тишину. Думаю самостоятельно. Уважаю границы.',
      strengths: ['Самостоятельность', 'Сосредоточенность', 'Уважение границ'],
      balance: ['Ждать чужого решения', 'Выбрать время наедине и время вместе', 'Отдалиться, когда нужна поддержка'],
      actions: [
        'Скажите, сколько времени хотите побыть в одиночестве и когда снова будете рядом.',
        'Покажите черновик в середине работы, пока его легко изменить.',
        'Предложите другу тихую прогулку вместо шумной встречи.',
        'Если нужна пауза, вместе выберите время продолжить разговор.',
        'Оставьте один способ связи с тем, кто может вам помочь.',
        'Проверьте, в каких задачах вам полезнее сначала поговорить, а в каких подумать самостоятельно.',
      ],
      observer: 'берёт время на размышление в одиночестве',
      observe: 'берёте время на размышление в одиночестве',
    },
    en: {
      portrait:
        'Quiet time may help you find your own solution. Independence gives you space to work in your own way. Others may find it hard to tell when you are ready for company.',
      motto: 'I value quiet. I think independently. I respect boundaries.',
      strengths: ['Independence', 'Focus', 'Respect for space'],
      balance: [
        'Waiting for others to decide',
        'Choosing time alone and time together',
        'Withdrawing when support would help',
      ],
      actions: [
        'Say how much time you need alone and when you will be back.',
        'Show a draft midway through a task while it is easy to change.',
        'Suggest a quiet walk instead of a noisy gathering.',
        'Agree on a time to resume the conversation before taking a break.',
        'Leave one way for someone you trust to reach you.',
        'Notice which tasks benefit from talking first and which from thinking alone.',
      ],
      observer: 'take time to think alone',
      observe: 'take time to think on your own',
    },
  },
  SZT: {
    ru: {
      portrait:
        'Вы можете замечать связи между вещами, которые на первый взгляд далеки друг от друга. Это даёт свежие идеи. Иногда мысль уже кажется ясной вам, пока окружающие ещё ищут связь между её частями.',
      motto: 'Связываю идеи. Вижу образы. Ищу новые пути.',
      strengths: ['Воображение', 'Любопытство', 'Изобретательность'],
      balance: [
        'Держаться только знакомых решений',
        'Замечать связи и проверять их',
        'Считать совпадение доказательством',
      ],
      actions: [
        'Поделитесь образом, который описывает ваше чувство, и расскажите, что он значит.',
        'Покажите на маленьком примере, как сработает необычная идея.',
        'Спросите, какие ассоциации у друга вызывает та же история.',
        'Попросите оппонента описать конкретный случай, о котором идёт речь.',
        'Запишите догадку отдельно от того, что можно увидеть или услышать.',
        'Для интересной закономерности найдите хотя бы одно исключение.',
      ],
      observer: 'предлагает неожиданную связь между двумя идеями',
      observe: 'предлагаете неожиданную связь между двумя идеями',
    },
    en: {
      portrait:
        'You may see connections between apparently unrelated things. This can spark fresh ideas. Sometimes the thought is already clear to you while others are still trying to connect the dots.',
      motto: 'I connect ideas. I think in images. I explore new paths.',
      strengths: ['Imagination', 'Curiosity', 'Ingenuity'],
      balance: [
        'Sticking to familiar solutions',
        'Seeing connections and checking them',
        'Treating coincidence as proof',
      ],
      actions: [
        'Share an image that captures your feeling and explain what it means.',
        'Show how your unusual idea would work on a small example.',
        'Ask what the same story brings to mind for a friend.',
        'Ask for a concrete example of what the disagreement is about.',
        'Write down your hunch separately from what you can see or hear.',
        'Look for one exception to an interesting pattern.',
      ],
      observer: 'suggest connections between seemingly unrelated ideas',
      observe: 'suggest connections between seemingly unrelated ideas',
    },
  },
  ANT: {
    ru: {
      portrait:
        'Возможно, вы быстро замечаете правила, которые мешают делу, и готовы предложить свой путь. Иногда за желанием действовать сразу трудно увидеть, чьи интересы защищает ограничение.',
      motto: 'Задаю вопросы. Проверяю правила. Беру инициативу.',
      strengths: ['Решительность', 'Инициатива', 'Независимость'],
      balance: [
        'Следовать инструкции, даже если она мешает',
        'Предложить изменение и учесть последствия',
        'Обойти правило за чужой счёт',
      ],
      actions: [
        'Перед изменением общих планов спросите, удобно ли это обоим.',
        'Предложите проверить новый порядок на одной задаче с согласия команды.',
        'Если обещание стало неудобным, предупредите друга до условленного срока.',
        'Уточните, что для каждого останется недопустимым даже в споре.',
        'Отложите на десять минут решение, которое будет сложно отменить.',
        'Найдите одно правило, которое стоит пересмотреть, и узнайте, зачем оно появилось.',
      ],
      observer: 'предлагает изменить правило, которое мешает делу',
      observe: 'предлагаете изменить правило, которое мешает делу',
    },
    en: {
      portrait:
        'You may notice when a rule gets in the way and feel ready to try a different route. The urge to act quickly can sometimes hide whose interests a limit protects.',
      motto: 'I ask questions. I challenge rules. I take initiative.',
      strengths: ['Decisiveness', 'Initiative', 'Independence'],
      balance: [
        'Following a rule that hinders the task',
        'Proposing change and considering its effects',
        'Bypassing a rule at someone else’s expense',
      ],
      actions: [
        'Check that a change of plans works for both of you.',
        'Ask the team to try a new process on one task.',
        'If a promise is hard to keep, let your friend know before the deadline.',
        'Agree on boundaries that matter even in a disagreement.',
        'Wait ten minutes before making a decision that is difficult to reverse.',
        'Find one rule worth reviewing and ask how it came about.',
      ],
      observer: 'suggest changing a rule that gets in the way',
      observe: 'suggest changing a rule that gets in the way',
    },
  },
  BOR: {
    ru: {
      portrait:
        'Похоже, эмоциональные перемены в важных отношениях могут быстро привлекать ваше внимание. Иногда это помогает заметить, что человеку трудно. При сильном волнении первая реакция может опережать понимание того, что произошло.',
      motto: 'Замечаю чувства. Дорожу близостью. Отзываюсь на перемены.',
      strengths: ['Чуткость', 'Вовлечённость', 'Отзывчивость'],
      balance: [
        'Не замечать перемен в настроении',
        'Замечать чувство и выбирать ответ',
        'Действовать на пике переживания',
      ],
      actions: [
        'Уточните, нужна ли близкому помощь или просто ваше присутствие.',
        'Когда меняется тон встречи, спросите, какой вопрос пока остался без ответа.',
        'Проверьте у друга, правильно ли вы поняли его настроение.',
        'Скажите, что вас задело, и сформулируйте одну просьбу.',
        'Назовите чувство и отложите важный ответ до момента, когда станет спокойнее.',
        'Вспомните, что помогло вам взять паузу в прошлом разговоре.',
      ],
      observer: 'замечает перемену настроения собеседника',
      observe: 'замечаете перемену настроения собеседника',
    },
    en: {
      portrait:
        'Emotional shifts in close relationships may catch your attention quickly. This can help you notice when someone is struggling. When feelings run high, a first reaction can come before you understand what happened.',
      motto: 'I notice feelings. I value closeness. I respond to change.',
      strengths: ['Sensitivity', 'Involvement', 'Responsiveness'],
      balance: [
        'Missing changes in mood',
        'Noticing feelings and choosing a response',
        'Acting at the peak of emotion',
      ],
      actions: [
        'Ask whether the other person wants help or simply company.',
        'If the tone of a meeting changes, ask which question is still open.',
        'Check that you understood how your friend feels.',
        'Say what hurt and make one request.',
        'Name the feeling and leave an important reply until you feel calmer.',
        'Recall what helped you pause in your last difficult conversation.',
      ],
      observer: 'notice a shift in another person’s mood',
      observe: 'notice a shift in another person’s mood',
    },
  },
  HIS: {
    ru: {
      portrait:
        'Возможно, вам легко передать настроение и увлечь людей рассказом. Отклик даёт вам понять, что контакт есть. Когда слушатели молчат, может захотеться заполнить паузу, хотя им нужно время подумать.',
      motto: 'Рассказываю ярко. Объединяю людей. Делюсь настроением.',
      strengths: ['Выразительность', 'Открытость', 'Умение увлечь'],
      balance: [
        'Оставить важное чувство невысказанным',
        'Поделиться и дать место ответу',
        'Занять собой весь разговор',
      ],
      actions: [
        'Расскажите о важном событии и спросите, как прошёл день близкого.',
        'Завершите рассказ одним предложением о решении, которого ждёте.',
        'Спросите о продолжении истории друга, прежде чем рассказать похожую свою.',
        'Повторите суть просьбы спокойнее и короче.',
        'Выберите одного внимательного слушателя для важного разговора.',
        'На следующей встрече оставьте паузу после вопроса. Заметьте, кто заговорит.',
      ],
      observer: 'рассказывает о событиях живо и выразительно',
      observe: 'рассказываете о событиях живо и выразительно',
    },
    en: {
      portrait:
        'You may find it easy to convey a mood and draw people into a story. Reactions tell you a connection is there. When listeners go quiet, it can be tempting to fill the pause as they think.',
      motto: 'I tell vivid stories. I bring people together. I share my enthusiasm.',
      strengths: ['Expression', 'Openness', 'Engagement'],
      balance: ['Leaving a feeling unspoken', 'Sharing and making room for a reply', 'Taking over the conversation'],
      actions: [
        'Share an important moment and ask about the other person’s day.',
        'End a story with one sentence about the decision you need.',
        'Ask how your friend’s story ended before sharing your own.',
        'Repeat your request more calmly and briefly.',
        'Choose one attentive listener for an important conversation.',
        'Pause after a question in your next meeting. Notice who speaks.',
      ],
      observer: 'tell stories with energy and expression',
      observe: 'tell stories with energy and expression',
    },
  },
  NAR: {
    ru: {
      portrait:
        'Возможно, вам важно воплощать свои идеи и видеть, что вклад замечен. Уверенность помогает взять ответственность за замысел. Критика особенно дорогой идеи иногда звучит как оценка вас самих.',
      motto: 'Отстаиваю идеи. Задаю цель. Веду за собой.',
      strengths: ['Уверенность', 'Амбициозность', 'Инициатива'],
      balance: ['Не предложить собственную идею', 'Отстаивать замысел и слушать возражения', 'Отклонять любую критику'],
      actions: [
        'Обсудите, чего каждый хочет от совместного плана.',
        'Назовите вклад коллеги, который улучшил ваш проект.',
        'Отметьте успех друга, не сравнивая его со своим.',
        'Спросите, какую часть решения собеседник предложил бы изменить.',
        'Отделите один неудачный результат от общей оценки своих способностей.',
        'Соберите два разных отзыва об идее и выберите, что проверите на практике.',
      ],
      observer: 'отстаивает свою идею при возражениях',
      observe: 'отстаиваете свою идею при возражениях',
    },
    en: {
      portrait:
        'You may care about making ideas real and having your contribution recognised. Conviction helps you take responsibility. Criticism of an idea you cherish may sometimes feel like a judgement of you.',
      motto: 'I stand up for ideas. I set goals. I take the lead.',
      strengths: ['Confidence', 'Ambition', 'Initiative'],
      balance: [
        'Keeping your ideas to yourself',
        'Defending an idea while hearing objections',
        'Dismissing all criticism',
      ],
      actions: [
        'Discuss what each of you wants from a shared plan.',
        'Name a colleague’s contribution that improved your project.',
        'Celebrate a friend’s success without comparing it to your own.',
        'Ask which part of your solution the other person would change.',
        'Separate one disappointing outcome from your overall abilities.',
        'Get two different views on an idea and choose what to test.',
      ],
      observer: 'defend their ideas when challenged',
      observe: 'stand up for your ideas when challenged',
    },
  },
  AVD: {
    ru: {
      portrait:
        'Возможно, перед важным шагом вы внимательно представляете реакцию окружающих. Это помогает подготовиться и подобрать слова. Если ожидание критики слишком сильное, первая попытка может откладываться снова и снова.',
      motto: 'Подбираю слова. Думаю наперёд. Уважаю чувства.',
      strengths: ['Тактичность', 'Предусмотрительность', 'Внимание к людям'],
      balance: [
        'Пропустить реакцию другого',
        'Учесть её и всё же высказаться',
        'Отказаться от попытки из страха оценки',
      ],
      actions: [
        'Поделитесь одним небольшим пожеланием, которое давно откладывали.',
        'Попросите отзыв на один абзац вместо всей работы.',
        'Пригласите друга на короткую прогулку, предложив два удобных дня.',
        'Если говорить сейчас трудно, напишите, к чему хотите вернуться.',
        'Выберите посильное действие, для которого не нужно ждать полной уверенности.',
        'После разговора сравните ожидаемую реакцию с тем, что услышали.',
      ],
      observer: 'заранее обдумывает, как другие воспримут его слова',
      observe: 'заранее обдумываете, как другие воспримут ваши слова',
    },
    en: {
      portrait:
        'You may think carefully about how people will respond before taking an important step. This can help you prepare and choose your words. Anticipated criticism can also keep delaying the first attempt.',
      motto: 'I choose my words. I think ahead. I respect feelings.',
      strengths: ['Tact', 'Foresight', 'Consideration'],
      balance: ['Missing a reaction', 'Taking it into account and speaking up', 'Giving up for fear of judgement'],
      actions: [
        'Share one small wish you have been holding back.',
        'Ask for feedback on one paragraph first.',
        'Invite a friend for a short walk and suggest two days.',
        'If talking feels hard, write down what you want to revisit.',
        'Choose a step you can take without waiting for complete confidence.',
        'Compare the response you expected with what you heard.',
      ],
      observer: 'think ahead about how their words will come across',
      observe: 'think ahead about how people will take your words',
    },
  },
  DEP: {
    ru: {
      portrait:
        'Обсуждение с близкими может помогать вам увидеть больше вариантов и решиться на первый шаг. Когда мнения расходятся, иногда трудно расслышать собственное желание.',
      motto: 'Ищу общий язык. Принимаю помощь. Ценю близость.',
      strengths: ['Сотрудничество', 'Доверие', 'Готовность учиться'],
      balance: ['Отказываться от любой помощи', 'Учитывать совет и выбирать самому', 'Ждать одобрения каждого шага'],
      actions: [
        'Предложите свой вариант выходных до того, как услышите остальные.',
        'Согласуйте, какие решения вы вправе принять самостоятельно.',
        'Спросите совета и скажите, какое решение хотите принять сами.',
        'Назовите хотя бы одно своё условие до поиска компромисса.',
        'Вместо общей просьбы о помощи назовите один конкретный шаг.',
        'Сделайте небольшой выбор без подсказки и посмотрите, что получится.',
      ],
      observer: 'обращается за советом перед важным решением',
      observe: 'обращаетесь за советом перед важным решением',
    },
    en: {
      portrait:
        'Talking things over with someone close may help you see more options and take a first step. When opinions differ, it can be hard to hear your own preference.',
      motto: 'I find common ground. I accept help. I value closeness.',
      strengths: ['Cooperation', 'Trust', 'Willingness to learn'],
      balance: ['Refusing all help', 'Taking advice and choosing for yourself', 'Waiting for approval at every step'],
      actions: [
        'Suggest a weekend plan before hearing other ideas.',
        'Agree on the decisions you can make independently.',
        'Ask for advice and say which choice you want to make yourself.',
        'Name one condition that matters to you before seeking compromise.',
        'Ask for help with one specific step.',
        'Make a small choice without advice and see what happens.',
      ],
      observer: 'ask for advice before important decisions',
      observe: 'ask for advice before important decisions',
    },
  },
  OBC: {
    ru: {
      portrait:
        'Похоже, вам важно понимать, как устроено дело и что считать хорошим результатом. Это помогает заметить мелкую ошибку до отправки работы. Если граница готовности размыта, трудно решить, когда уже достаточно.',
      motto: 'Навожу порядок. Замечаю детали. Довожу до конца.',
      strengths: ['Точность', 'Организованность', 'Терпение'],
      balance: ['Упустить важную деталь', 'Проверить главное и завершить', 'Бесконечно улучшать готовое'],
      actions: [
        'Договоритесь, что дома важно обоим, а что каждый может делать по-своему.',
        'Разделите список правок на обязательные до отправки и те, что могут подождать.',
        'Оставьте часть совместного дня без расписания.',
        'Выберите один существенный вопрос и отложите спор о мелочах.',
        'Определите одну проверку, после которой сможете закончить дело.',
        'Проследите, какая из последних трёх правок действительно улучшила результат.',
      ],
      observer: 'проверяет детали перед завершением дела',
      observe: 'проверяете детали перед завершением дела',
    },
    en: {
      portrait:
        'You may want a clear sense of how a task works and what a good outcome looks like. This can help you catch small mistakes early. Without a clear finish line, it can be hard to tell when you have done enough.',
      motto: 'I bring order. I notice details. I follow through.',
      strengths: ['Precision', 'Organisation', 'Patience'],
      balance: ['Missing a key detail', 'Checking what matters and finishing', 'Endlessly refining finished work'],
      actions: [
        'Agree on what matters to both of you at home and what each can do their own way.',
        'Separate essential edits from those that can wait.',
        'Leave part of a day with friends unscheduled.',
        'Pick one substantial issue and leave the details for later.',
        'Choose one final check after which you can stop.',
        'Review your last three edits. Which one really improved the result?',
      ],
      observer: 'check the details before finishing a task',
      observe: 'check the details before finishing a task',
    },
  },
}
export function getCharacterReading(code: PersonalityTypeCode, locale: string) {
  return readings[code]?.[locale === 'ru' ? 'ru' : 'en']
}
