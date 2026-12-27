import type { PersonalityTypeCode } from './personality-types'

type Language = 'ru' | 'en'

const books = {
  quiet: {
    ru: ['Сьюзан Кейн. «Интроверты»', 'https://www.mann-ivanov-ferber.ru/catalog/product/quiet/'],
    en: [
      'Susan Cain. Quiet',
      'https://www.penguinrandomhouse.com/books/22821/quiet-by-susan-cain/9780307352149/readers-guide/',
    ],
  },
  guntrip: {
    ru: [
      'Гарри Гантрип. «Шизоидные явления, объектные отношения и самость»',
      'https://rusneb.ru/catalog/000199_000009_007574206/',
    ],
    en: [
      'Harry Guntrip. Schizoid Phenomena, Object Relations and the Self',
      'https://www.routledge.com/Schizoid-Phenomena-Object-Relations-and-the-Self/Guntrip/p/book/9780429479724',
    ],
  },
  communication: {
    ru: [
      'Маршалл Розенберг. «Ненасильственное общение. Язык жизни»',
      'https://rusneb.ru/catalog/000200_000018_RU_NLR_BIBL_A_012068383/',
    ],
    en: [
      'Marshall Rosenberg. Nonviolent Communication',
      'https://www.cnvc.org/store/nonviolent-communication-a-language-of-life',
    ],
  },
  compassion: {
    ru: [
      'Кристин Нефф. «Самосострадание»',
      'https://www.litres.ru/book/kristin-neff/samosostradanie-o-sile-sochuvstviya-i-dobroty-k-sebe-64837797/',
    ],
    en: ['Kristin Neff. Self-Compassion', 'https://self-compassion.org/books-by-kristin-neff/'],
  },
  work: {
    ru: [
      'Остин Клеон. «Покажи свою работу!»',
      'https://www.mann-ivanov-ferber.ru/catalog/product/pokaji_svoju_rabotu/',
    ],
    en: ['Austin Kleon. Show Your Work!', 'https://austinkleon.com/show-your-work/'],
  },
} as const

interface Chapter {
  story: string
  keep: string
  alternative: string
  phrase: string
  reading: [keyof typeof books, string][]
}

// Примеры для сверки с опытом. По одному баллу нельзя узнать причину поступка.
const chapters: Partial<Record<PersonalityTypeCode, Record<Language, Chapter>>> = {
  SZD: {
    ru: {
      story:
        'Представьте тихий вечер вдвоём. Вы читаете, рядом кто-то рисует. Вы показываете смешную строчку, смеётесь вместе и снова открываете книгу. Для кого-то именно так и выглядит близость. А после шумной встречи иногда хочется побыть в одиночестве, даже если встреча удалась.',
      keep:
        'Вам можно любить людей и беречь время наедине с собой. Если вам хорошо в тишине и вы можете обратиться к близким, когда хотите, такой ритм можно сохранить. Количество встреч за неделю мало говорит о глубине отношений.',
      alternative:
        'Иногда вы уходите из компании, потому что хочется тишины. В другой раз хочется остаться, но трудно войти в общий разговор. Со стороны эти вечера могут выглядеть одинаково. Вспомните, чего вам хотелось по дороге домой. Побыть в одиночестве, поговорить с кем-то вдвоём или вернуться в компанию?',
      phrase: 'Как здорово, что мы увиделись. Сейчас мне хочется тишины. Может, завтра прогуляемся вдвоём?',
      reading: [
        [
          'quiet',
          'О том, как найти свой ритм среди людей и дать себе время подумать. Интроверсия — смежная тема, у этой шкалы другой смысл.',
        ],
        [
          'guntrip',
          'Для углублённого чтения об уединении и потребности в контакте. Слово «шизоидный» здесь относится к психоаналитической традиции. Автор разбирает клинические случаи. По баллу этой шкалы нельзя переносить их на себя.',
        ],
      ],
    },
    en: {
      story:
        'Imagine a quiet evening together. You read while someone beside you sketches. You share a funny line, laugh together and go back to your book. For some people this is what closeness feels like. Even a wonderful evening with friends may leave you wanting time alone.',
      keep:
        'You can love people and treasure your time alone. If quiet time feels good and you can reach out when you want company, that rhythm may suit you. The number of times you meet each week says little about how close you are.',
      alternative:
        'You might leave a party because you want quiet. Another time, you might want to stay but find it hard to join the conversation. The two evenings can look alike. Think about the trip home. Did you want time alone, a chat with one person or a way back into the group?',
      phrase: 'I’m so glad we got together. I could use some quiet now. Want to go for a walk together tomorrow?',
      reading: [
        [
          'quiet',
          'On finding your own social rhythm and time to think. Introversion is a related topic. This scale measures something different.',
        ],
        [
          'guntrip',
          'A deeper look at solitude and the wish for connection. The author uses the term “schizoid” in a psychoanalytic tradition. A score cannot tell you whether these clinical cases apply to you.',
        ],
      ],
    },
  },
  PAR: {
    ru: {
      story:
        'Друг предлагает вместе снять дом на выходные. Пока остальные выбирают комнаты, вам хочется понять, кто получит предоплату и что будет при отмене. Друг может услышать в вопросах сомнение в его честности.',
      keep:
        'Вы вправе читать условия и задавать вопросы перед общим решением. Иногда именно ясная договорённость позволяет расслабиться и предвкушать поездку вместе со всеми.',
      alternative:
        'Если ответа пока нет, возможно, друг сам ещё ждёт сообщения хозяина. Попробуйте отделить то, что вы уже знаете, от того, что хотите проверить.',
      phrase: 'Я за поездку. Мне будет спокойнее, если мы вместе посмотрим условия возврата.',
      reading: [[
        'communication',
        'Для разговора о сомнениях. Обратите внимание на различие между наблюдением и догадкой о чужих намерениях.',
      ]],
    },
    en: {
      story:
        'A friend proposes renting a weekend house together. While others pick rooms, you want to know who takes the deposit and what happens if you cancel. Your friend may hear doubt about their honesty.',
      keep:
        'You can ask questions before committing. Sometimes a clear agreement is what lets you relax and look forward to the trip.',
      alternative:
        'Your friend may still be waiting for the owner to reply. Separate what you already know from what you want to check.',
      phrase: 'I’m in. I’d feel more at ease if we looked at the cancellation terms together.',
      reading: [[
        'communication',
        'For talking about doubts. Look for the distinction between an observation and an assumption about someone’s intentions.',
      ]],
    },
  },
  SZT: {
    ru: {
      story:
        'На обсуждении нового проекта вам вспоминается устройство знакомого парка. Коллеги ещё говорят о меню сайта, а вы уже представляете дорожки и указатели. Чтобы вас поняли, иногда достаточно назвать одну общую деталь.',
      keep:
        'Можно думать образами и сохранять неожиданные ассоциации. Полезной идее порой нужно время, чтобы обрести форму, понятную другим.',
      alternative:
        'Если собеседник переспрашивает, возможно, ему интересна связь, которую вы уловили. Поможет рисунок или пример, на котором можно проверить догадку.',
      phrase: 'Мне это напомнило парк. Давайте покажу на схеме, где человеку понадобится указатель.',
      reading: [['work', 'Как показать путь от первой ассоциации до понятного другим замысла.']],
    },
    en: {
      story:
        'A new project reminds you of a familiar park. Colleagues are discussing the site menu while you picture paths and signs. Naming one shared detail might help others follow.',
      keep:
        'You can think in pictures and keep unexpected connections. It can take time for an idea to find a form you can share.',
      alternative:
        'Someone asking a second question may be curious about the connection. Try a sketch or an example you can test together.',
      phrase: 'I picture a park. Let me sketch where a visitor might need a sign.',
      reading: [['work', 'Ways to take others along from a first association to a clear idea.']],
    },
  },
  ANT: {
    ru: {
      story:
        'В команде каждую заявку согласуют три человека. Вы замечаете, что два шага дублируют друг друга, и хочется сразу их убрать. Для коллег один из них может оказаться единственной возможностью проверить свою часть.',
      keep:
        'Можно сомневаться в привычных правилах и искать более простой путь. Хорошая проверка идеи оставляет тем, кого она затронет, возможность согласиться или отказаться.',
      alternative:
        'Коллега может возражать, потому что именно он отвечает за последствия ошибки. Спросите, какой риск важно учесть до эксперимента.',
      phrase: 'Предлагаю попробовать на одном примере. Кого затронет изменение и как вернёмся назад, если станет хуже?',
      reading: [[
        'communication',
        'Как предложить изменение, услышать возражение и оставить другому человеку право выбора.',
      ]],
    },
    en: {
      story:
        'Three people approve each request. Two steps seem identical and you want to remove them. For a colleague, one step may be the only chance to check their part.',
      keep:
        'It is fine to question routines and look for a simpler way. People affected by a trial need a real opportunity to agree or decline.',
      alternative:
        'A colleague may object because they handle the consequences of mistakes. Ask which risk matters to them before trying the change.',
      phrase: 'Could we try one example? Who would be affected and how could we undo it if things got worse?',
      reading: [['communication', 'How to propose a change, listen to objections and leave room for a choice.']],
    },
  },
  BOR: {
    ru: {
      story:
        'После долгой переписки близкий человек отвечает одним словом. Перемена может сразу броситься в глаза. Когда отношения дороги, даже короткая пауза иногда отзывается очень сильно.',
      keep:
        'Вам может быть важна ясность в отношениях. Вы вправе сказать, что задело, и попросить немного тепла. Решение о том, как ответить, можно принять позднее.',
      alternative:
        'По одному слову трудно отличить обиду от усталости или спешки. Что вы точно заметили и что хотелось бы услышать от самого человека?',
      phrase: 'У нас изменился тон разговора, и я волнуюсь. Как ты сейчас? Можем поговорить, когда будет удобно?',
      reading: [['compassion', 'Для моментов, когда к тревоге добавляется упрёк себе за слишком сильную реакцию.']],
    },
    en: {
      story:
        'After a long exchange someone close replies with a single word. You may notice the shift right away. When a relationship matters, even a brief silence can feel intense.',
      keep:
        'It is reasonable to want clarity. You can name what hurt and ask for some warmth. You can also take time before deciding how to respond.',
      alternative:
        'One word leaves several possibilities, including hurt, fatigue and hurry. What did you observe and what would you like to hear from the person?',
      phrase: 'The tone seems different and I’m worried. How are you doing? Could we talk when you have time?',
      reading: [['compassion', 'For times when you find yourself judging the intensity of your own reaction.']],
    },
  },
  HIS: {
    ru: {
      story:
        'Вы рассказываете о поездке и подмечаете, на каком месте друзья начинают смеяться. Возникает желание задержаться на этой детали. Иногда именно отклик слушателей помогает вспомнить самое интересное.',
      keep:
        'Чувствовать удовольствие от внимания естественно. Вы можете рассказывать с выражением, менять голос и шутить. Даже тихий собеседник может с удовольствием вас слушать.',
      alternative:
        'Если человек притих, возможно, он хочет вставить свою историю и ждёт паузы. Можно передать ему слово и посмотреть, что изменится.',
      phrase: 'А у тебя бывало что-то похожее? Мне интересно, как это было у тебя.',
      reading: [[
        'work',
        'Если хочется найти собственную манеру рассказывать о том, что вы делаете, и услышать отклик.',
      ]],
    },
    en: {
      story:
        'While telling friends about a trip, you notice the moment they start laughing. You want to linger over that detail. Sometimes their response helps you remember the best part.',
      keep:
        'Enjoying attention is natural. You can tell a story with gestures, different voices and humour. A quiet listener may be enjoying it too.',
      alternative:
        'Someone who has fallen silent may be waiting to share a story. Pause and see what happens when you invite them in.',
      phrase: 'Has anything like that ever happened to you? I’d love to hear about it.',
      reading: [['work', 'For finding your own voice when sharing your work and inviting a response.']],
    },
  },
  NAR: {
    ru: {
      story:
        'Работу приняли с коротким «спасибо». У вас за плечами несколько трудных переделок, и особенно хотелось бы услышать, заметил ли кто-нибудь разницу между первым и последним вариантом.',
      keep:
        'Можно гордиться результатом и хотеть, чтобы ваш вклад видели. Конкретный отзыв помогает понять, на что стоило потратить силы.',
      alternative:
        'Краткий ответ может означать, что человеку всё понравилось и он уже взял работу в дело. Попробуйте спросить о той части, в которую вложились больше всего.',
      phrase: 'Мне особенно важен финал. Можешь рассказать, что в нём запомнилось?',
      reading: [['compassion', 'О том, как поддерживать себя, когда оценка других расходится с ожиданиями.'], [
        'work',
        'Как сделать видимым путь к результату и отдать должное тем, кто помог.',
      ]],
    },
    en: {
      story:
        'You get a brief thank you for a project that took several difficult revisions. You might want to know whether anyone noticed what changed between the first draft and the last.',
      keep:
        'It is fine to take pride in your work and want your contribution to be seen. Specific feedback helps you see where your effort paid off.',
      alternative:
        'A short reply might mean someone liked the result and is already using it. Ask about the part you put the most effort into.',
      phrase: 'The ending really matters to me. What stayed with you about it?',
      reading: [['compassion', 'On supporting yourself when feedback falls short of your hopes.'], [
        'work',
        'On sharing the process and giving credit to the people who helped.',
      ]],
    },
  },
  AVD: {
    ru: {
      story:
        'Черновик уже готов. Отдать его одному знакомому читателю кажется посильным, а мысль о публикации в общем чате заставляет ещё раз перечитать каждую строчку.',
      keep:
        'Можно выбирать, кому и когда показывать что-то важное. Небольшая аудитория иногда даёт достаточно пространства, чтобы попробовать непривычный для себя способ говорить.',
      alternative:
        'Вы откладываете отправку, потому что хотите ещё поработать над текстом, или вас останавливает возможная оценка? От этого зависит, что сейчас поможет.',
      phrase:
        'Мне пока хочется показать только начало. Скажи, пожалуйста, в каком месте стало интересно читать дальше.',
      reading: [['compassion', 'Если после замечания трудно перестать мысленно ругать себя.'], [
        'work',
        'О небольших шагах от личного черновика к первой аудитории.',
      ]],
    },
    en: {
      story:
        'The draft is ready. Sharing it with one familiar reader seems possible, but thinking of posting in a group chat makes you reread every line.',
      keep:
        'You can choose who gets to see something important and when. A small audience can give you room to try an unfamiliar way of expressing yourself.',
      alternative:
        'Do you want to revise the text further, or are you hesitating because of possible criticism? Each calls for a different kind of help.',
      phrase: 'I’m ready to share just the beginning. Could you tell me what made you want to read on?',
      reading: [['compassion', 'If you keep criticising yourself after a difficult comment.'], [
        'work',
        'Small steps from a private draft to your first audience.',
      ]],
    },
  },
  DEP: {
    ru: {
      story:
        'Вы выбираете между двумя вариантами и звоните другу. Уже на середине объяснения становится слышно, о каком из них вы говорите с большим интересом.',
      keep:
        'Можно думать в диалоге и опираться на опыт близких. Попросить совета и самостоятельно решить, что из него взять, вполне совместимо.',
      alternative:
        'Иногда хочется услышать мнение, иногда важнее, чтобы рядом побыли, пока вы решаете. Собеседнику проще помочь, если он знает, что нужно сейчас.',
      phrase: 'Можно я проговорю оба варианта? Сначала просто послушай, потом мне пригодится твой взгляд.',
      reading: [['communication', 'Как различать потребность в поддержке и конкретную просьбу к близкому человеку.']],
    },
    en: {
      story:
        'You call a friend to talk through two options. Halfway through, you hear how much more interested you sound when describing one of them.',
      keep:
        'You can think in conversation and draw on other people’s experience. You can ask for advice and still decide what fits.',
      alternative:
        'Sometimes you want an opinion. Sometimes you want company while you decide. It helps your listener to know which you need today.',
      phrase: 'Could I talk through both options? Please just listen at first. Then I’d like your perspective.',
      reading: [['communication', 'How to turn a need for support into a specific request.']],
    },
  },
  OBC: {
    ru: {
      story:
        'Перед поездкой вы замечаете, что между двумя поездами всего семь минут и предстоит сменить платформу. Для друзей это мелочь, а вам спокойнее найти запасной маршрут заранее.',
      keep:
        'Можно любить порядок и получать удовольствие от точной работы. Внимание к деталям бывает особенно ценно там, где одну пропущенную строчку трудно исправить.',
      alternative:
        'Имеет ли следующая проверка значение для самой поездки? Если запасной путь уже найден, возможно, вы захотите оставить часть дня свободной для спонтанных решений.',
      phrase: 'Давайте я проверю пересадки, а чем заняться после приезда, выберем на месте.',
      reading: [[
        'work',
        'О том, как поделиться промежуточным результатом, даже если список возможных улучшений ещё длинный.',
      ]],
    },
    en: {
      story:
        'Before a trip you notice that a change of trains leaves seven minutes to switch platforms. It seems minor to friends, but having a backup route might help you relax.',
      keep:
        'You can enjoy order and precision. Careful attention is especially valuable when a missed detail would be difficult to fix later.',
      alternative:
        'Would another check change the trip? Once there is a backup plan, you might like to leave part of the day open.',
      phrase: 'I’ll check the connections. How about we decide what to do when we get there?',
      reading: [[
        'work',
        'On sharing something in progress while there is still a long list of possible improvements.',
      ]],
    },
  },
}

export function getTraitChapter(code: PersonalityTypeCode, lang: Language) {
  const chapter = chapters[code]?.[lang]
  if (!chapter) { return }
  return {
    ...chapter,
    reading: chapter.reading.map(([key, reason]) => {
      const [title, url] = books[key][lang]
      return { title, url, reason }
    }),
  }
}
