import type { PersonalityTypeCode } from './personality-types'

type Language = 'ru' | 'en'

// Обзоры, границы интерпретации и проверенные издания собраны в docs/character-research.
const books = {
  quiet: {
    ru: {
      title: 'Сьюзан Кейн. «Интроверты»',
      url: 'https://www.mann-ivanov-ferber.ru/assets/media/files-2/quiet/introverts-read.pdf#page=2',
    },
    en: {
      title: 'Susan Cain. Quiet',
      url: 'https://www.penguinrandomhouse.com/books/22821/quiet-by-susan-cain/',
    },
  },
  stress: {
    ru: {
      title: 'ВОЗ. «Важные навыки в периоды стресса»',
      url: 'https://www.who.int/docs/default-source/mental-health/sh-2020-rus-3-web.pdf',
    },
    en: {
      title: 'WHO. Doing What Matters in Times of Stress',
      url: 'https://www.who.int/publications/i/item/9789240003927',
    },
  },
  share: {
    ru: {
      title: 'Остин Клеон. «Покажи свою работу!»',
      url: 'https://www.mann-ivanov-ferber.ru/catalog/product/pokaji_svoju_rabotu/',
    },
    en: {
      title: 'Austin Kleon. Show Your Work!',
      url: 'https://www.hachettebookgroup.com/titles/austin-kleon/show-your-work/9780761181361/',
    },
  },
  perfect: {
    ru: {
      title: 'Тал Бен-Шахар. «Парадокс перфекциониста»',
      url:
        'https://www.mann-ivanov-ferber.ru/assets/files/bookparts/the_pursuit_of_perfect/new_new_new_perfect_read.pdf#page=3',
    },
    en: {
      title: 'Tal Ben-Shahar. The Pursuit of Perfect',
      url:
        'https://www.mheducation.com/highered/mhp/product/pursuit-perfect-how-stop-chasing-perfection-start-living-richer-happier-life.html',
    },
  },
} as const

interface Chapter {
  title: string
  paragraphs: string[]
  quotes: string[]
  note: string
  sources: { title: string; url: string; reason: string }[]
}

type BilingualChapter = Record<Language, Chapter> & { book: keyof typeof books }

const chapters: Partial<Record<PersonalityTypeCode, BilingualChapter>> = {
  SZD: {
    book: 'quiet',
    ru: {
      title: 'Место для тишины',
      paragraphs: [
        'Бывало, что вы соскучились по человеку, а когда встретились, больше всего хотелось просто посидеть рядом? Вы читаете, он разбирает фотографии. Иногда зовёт посмотреть удачный кадр. Вечером вы расходитесь с чувством, что наконец побыли вместе. Так тоже можно быть близкими.',
        'В другой день та же тишина может ощущаться иначе. После ссоры вы ещё подбираете слова. Кажется, что одна лишняя реплика всё испортит. А человек рядом уже гадает, хотите ли вы вообще с ним говорить. Возможно, вам нужна передышка. Возможно, вы сами ждёте, что кто-то первым подойдёт. Это разные желания, и у каждого есть место.',
        'На работе бывает легче принести на встречу набросок, чем придумывать при всех. В тишине получается довести мысль до конца. Если коллеги долго не видят черновика, они могут решить, что вы отказались от общей задачи. Иногда достаточно поделиться вопросом, над которым вы думаете.',
        'Вспомните один недавний вечер наедине с собой. Как вы себя чувствовали к концу вечера? Если стало спокойно и вы довольны своим выбором, этот ритм можно беречь. Если хотелось позвонить, но было страшно помешать, попробуйте предложить понятный вам обоим способ побыть рядом.',
      ],
      quotes: [
        'Я скучаю. Сил на разговор мало. Пойдём пройдёмся вместе?',
        'Я хочу продолжить разговор, но пока не нахожу слов. Давай после ужина вернёмся к этому?',
      ],
      note:
        'Глава 3 о самостоятельной и совместной работе. Как договориться с командой о времени для черновика. Интроверсия здесь смежная тема.',
      sources: [
        {
          title: 'Шизоидное расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/шизоидное-расстройство-личности-шрл',
          reason:
            'Справочник MSD, раздел «Симптомы». Чем желание побыть одному отличается от устойчивых трудностей в отношениях.',
        },
        {
          url: 'https://pubmed.ncbi.nlm.nih.gov/23281676/',
          title: 'Triebwasser и соавт., 2012 · на английском',
          reason: 'Почему за одним названием могут стоять разные переживания и что ограничивает точность категории.',
        },
        {
          title: 'Гарри Гантрип. «Шизоидные явления, объектные отношения и самость»',
          url: 'https://rusneb.ru/catalog/000199_000009_007574206/',
          reason:
            'Психоаналитический взгляд на близость и уединение. Это историческая теория и клинические наблюдения. По баллу нельзя судить о причинах ваших чувств.',
        },
      ],
    },
    en: {
      title: 'Room for quiet',
      paragraphs: [
        'Have you ever missed someone, then felt perfectly happy sitting next to them without saying much? You read while they sort through photos. Now and then they show you a favourite. At the end of the evening you feel close again.',
        'The same silence can feel different after an argument. You might be choosing your words, worried that one more sentence will make things worse. The other person may be wondering whether you still want to talk. You might want a break, or you might be hoping they’ll reach out first.',
        'At work, drafting an idea alone can help you follow a thought through. If nobody sees the draft, they may think you’ve dropped the project. You could share just the question you’re working on.',
        'Think of a recent evening alone. If it felt right, keep that space. If you wanted company but worried about intruding, try inviting someone to do something quiet.',
      ],
      quotes: [
        'I’ve missed you. I don’t feel much like talking today. Want to go for a walk together?',
        'I want to finish this conversation. I need time to find the words. Could we try again after dinner?',
      ],
      note: 'Try chapter 3 of Quiet when planning solo time for a first draft. Introversion is a related topic.',
      sources: [
        {
          title: 'Schizoid Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/schizoid-personality-disorder',
          reason: 'MSD Manual, Symptoms. How wanting time alone differs from ongoing difficulties in relationships.',
        },
        {
          url: 'https://pubmed.ncbi.nlm.nih.gov/23281676/',
          title: 'Triebwasser et al., 2012',
          reason: 'Why a single category can cover different experiences, and where its limits lie.',
        },
        {
          title: 'Harry Guntrip. Schizoid Phenomena, Object Relations and the Self',
          url:
            'https://www.routledge.com/Schizoid-Phenomena-Object-Relations-and-the-Self/Guntrip/p/book/9780429479724',
          reason:
            'A historical psychoanalytic account of closeness and solitude. Its clinical observations cannot explain your feelings based on a score.',
        },
      ],
    },
  },
  PAR: {
    book: 'stress',
    ru: {
      title: 'Сколько мне нужно знать, прежде чем согласиться',
      paragraphs: [
        'Друг отменяет ужин во второй раз. Возникает мысль «Может, он просто не хочет со мной видеться?» От такой мысли бывает больно ещё до того, как друг объяснил причину. Для друга ваше короткое «понятно» может прозвучать так, будто вы спокойно перенесли встречу.',
        'Своё время можно поберечь. Можно пока не освобождать ещё один вечер и посмотреть, предложит ли друг дату сам. Возможно, в прошлый раз вам действительно не сказали всей правды. Возможно, оба раза помешали обстоятельства. Для решения о своём вечере достаточно знать, что договорённость пока ненадёжна.',
        'На работе внимание к неясным условиям помогает заметить, что у проекта нет ответственного. Если начать с «вы хотите повесить всё на меня», собеседник может заняться защитой своих намерений. Попробуйте назвать один пробел, который изменит ваше решение.',
      ],
      quotes: [
        'Кто будет принимать работу и в каких случаях мне придётся её переделать? Я хочу договориться об этом до начала.',
      ],
      note:
        'Часть 2 «Освобождаемся от крючка». Предлагает заметить, как догадка захватывает внимание. Это способ сделать паузу перед решением. При реальной угрозе человек вправе защищаться и искать помощь.',
      sources: [
        {
          title: 'Параноидальное расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/параноидальное-расстройство-личности',
          reason:
            'Справочник MSD, раздел «Симптомы». Как отличают осторожность в конкретной ситуации от повторяющегося недоверия в разных отношениях.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5793931/',
          title: 'Lee, 2017 · на английском',
          reason: 'Как исследуют недоверие и почему по одному сомнению нельзя узнать его причину.',
        },
      ],
    },
    en: {
      title: 'What do I need to know before I say yes?',
      paragraphs: [
        'A friend cancels dinner twice. “Maybe they don’t want to see me” can hurt as much as hearing it out loud. Your short “okay” might leave them thinking you’re fine with the change.',
        'It’s reasonable to protect your time. You could let them suggest the next date. They may have left something out, or life may simply have got in the way. You can keep your evening free while the plan is uncertain.',
        'At work, looking closely at the terms might reveal that nobody owns the final decision. An accusation can leave everyone defending their intentions. Try asking for the one missing detail that would change your answer.',
      ],
      quotes: [
        'Who signs off on the work, and when would I need to redo it? I’d like to agree on that before we start.',
      ],
      note:
        'Part 2, “Unhooking”, offers a way to notice an absorbing thought before acting on it. Take real risks seriously.',
      sources: [
        {
          title: 'Paranoid Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/paranoid-personality-disorder',
          reason:
            'MSD Manual, Symptoms. How caution in one situation differs from persistent mistrust across relationships.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5793931/',
          title: 'Lee, 2017',
          reason: 'How researchers study mistrust and why a moment of doubt cannot tell us its cause.',
        },
      ],
    },
  },
  SZT: {
    book: 'stress',
    ru: {
      title: 'История, которую я вижу в деталях',
      paragraphs: [
        'Перед переездом вы несколько раз слышите одну и ту же песню. Она напоминает о доме. Возможно, благодаря ей вы впервые понимаете, с чем особенно жалко расставаться. Близкому человеку хватит одной строчки, чтобы вспомнить то же лето. А другой собеседник услышит слово «знак» и решит, что вы уже передумали ехать.',
        'Талисман в чемодане тоже может значить разное. Кто-то так хранит память о подарившем его человеке, кто-то следует семейной традиции. Свой смысл можно оставить при себе.',
        'На работе образ порой помогает объяснить запутанную идею. Чтобы коллеги могли её обсудить, попробуйте добавить к образу деталь, которую все видят. А когда от совпадения зависит важное решение, отдельно назовите, что о ситуации известно и что ещё стоит узнать.',
      ],
      quotes: [
        'После этой песни мне захотелось чаще бывать дома. Давай посмотрим, сможем ли мы приезжать на выходные.',
      ],
      note:
        'Часть 1 «Заземляемся». Упражнение с направлением внимания на окружающее. Можно попробовать, когда хочется вернуться к текущему делу. Наличие ассоциаций само по себе не требует упражнений.',
      sources: [
        {
          title: 'Шизотипическое расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/шизотипическое-расстройство-личности-шрл',
          reason:
            'Справочник MSD, раздел «Симптомы». Статья использует название из DSM. В МКБ-11 шизотипическое расстройство рассматривают отдельно от расстройств личности.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6170383/',
          title: 'Kirchner и соавт., 2018 · на английском',
          reason: 'Как различия между классификациями и способами оценки влияют на сопоставимость исследований.',
        },
      ],
    },
    en: {
      title: 'The stories I find in details',
      paragraphs: [
        'Just before a move you keep hearing the same song. It reminds you of home. You suddenly realise what you’ll miss most. Someone close may remember the very same summer. Someone else might hear you call it a sign and assume you’ve decided to stay.',
        'A charm in a suitcase might be a reminder of the person who gave it to you or a family tradition. You can keep that meaning private.',
        'At work, a metaphor can make a tangled idea easier to share. Add one detail your colleagues can see for themselves. When an important choice is involved, give the association its own place alongside what you know and what you still need to find out.',
      ],
      quotes: [
        'That song made me realise how much I’ll want to visit home. Could we see whether weekend trips would work?',
      ],
      note: 'Part 1, “Grounding”, offers an exercise for bringing your attention back to the task at hand.',
      sources: [
        {
          title: 'Schizotypal Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/schizotypal-personality-disorder',
          reason:
            'MSD Manual, Symptoms. The article uses the DSM term. ICD-11 classifies schizotypal disorder separately from personality disorders.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6170383/',
          title: 'Kirchner et al., 2018',
          reason: 'How diagnostic systems and assessment methods affect comparisons across studies.',
        },
      ],
    },
  },
  ANT: {
    book: 'stress',
    ru: {
      title: 'Право изменить план',
      paragraphs: [
        'Иногда лучший день рождения начинается с решения сесть на первую электричку и поехать к морю. Вам может нравиться само чувство, что план ещё можно менять. А друг уже заплатил за билеты на вечер и впервые слышит про поездку. Для него сюрприз начинается с вопроса, кто теперь потеряет деньги.',
        'Вполне нормально предложить другой план. Важно оставить остальным их долю выбора. Можно поехать одному, договориться об обмене билетов или сохранить вечернюю встречу. Если вы уже подвели друга, стоит признать это и обсудить, как возместить потерю.',
        'На работе желание убрать лишнее согласование иногда помогает сэкономить целый день. Возможно, вас тянет попробовать новое. А может быть, вы устали от бессмысленного ожидания. Перед тем как менять общий порядок, выясните, кого защищает этот шаг. Чужие данные и обещания требуют отдельного разрешения.',
      ],
      quotes: [
        'Я хочу поменять наш план. Ты уже на что-то потратился? Если тебе неудобно, оставим договорённость в силе.',
      ],
      note:
        'Часть 3 «Действуем согласно своим ценностям». Выбрать действие, которое сохраняет одновременно свободу и ответственность перед другими. Вопрос для чтения — кто понесёт цену моей инициативы?',
      sources: [
        {
          title: 'Антисоциальное расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/антисоциальное-расстройство-личности-арл',
          reason:
            'Справочник MSD, раздел «Симптомы». Почему спонтанность и устойчивое нарушение прав других требуют разных объяснений.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12079384/',
          title: 'Black, 2025 · на английском',
          reason: 'Какую роль в клинической оценке играет история поведения и чего нельзя узнать из анкеты.',
        },
      ],
    },
    en: {
      title: 'Changing the plan',
      paragraphs: [
        'A birthday trip to the sea on the first train out might be your idea of a great day. You enjoy having room to improvise. A friend who already paid for evening tickets may be wondering who will cover the loss.',
        'It’s fine to suggest a change. Leave the other person room to choose, too. You could travel solo, exchange the tickets together or keep the evening plan. If you’ve let someone down, acknowledge it and discuss how to cover the cost.',
        'At work, questioning an approval step might save a day. Maybe you like trying things out, or maybe you’re tired of waiting. Find out whom the step protects before changing a shared process. Get permission before using someone else’s data or changing a commitment on their behalf.',
      ],
      quotes: [
        'I’d like to change our plans. Have you already paid for anything? We can stick to our agreement if that works better for you.',
      ],
      note:
        'Part 3, “Acting on Your Values”, invites you to consider how you want to act when your freedom affects someone else.',
      sources: [
        {
          title: 'Antisocial Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/antisocial-personality-disorder',
          reason:
            'MSD Manual, Symptoms. Why spontaneity and a persistent disregard for other people’s rights call for different explanations.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12079384/',
          title: 'Black, 2025',
          reason: 'Why a person’s history matters in an assessment and what a questionnaire cannot tell us.',
        },
      ],
    },
  },
  BOR: {
    book: 'stress',
    ru: {
      title: 'Я так ждал этой встречи',
      paragraphs: [
        'Вы весь день собирали смешные мелочи, чтобы вечером рассказать другу. За час до встречи приходит «сегодня не могу». Сначала хочется ответить «тогда вообще забудь». Через минуту хочется позвонить и услышать, что вы всё ещё важны. Две такие реакции могут уместиться в одну минуту.',
        'Друг видит только сообщение. Возможно, для него поменялось только расписание. Для вас, возможно, исчезла единственная за неделю возможность выговориться. Больно бывает и от самой отмены, и от того, что договорённость срывается уже третий раз. Во втором случае можно обсудить, как дальше строить планы.',
        'На работе так же может задеть внезапный перенос обсуждения, к которому вы долго готовились. Сильная реакция иногда помогает понять, чего именно вам недостаёт. Попробуйте сохранить первую реплику в черновике и дописать, о чём хочется попросить. Даже если обида осталась, просьбу уже можно сформулировать.',
      ],
      quotes: [
        'Мне обидно. Очень хотелось поговорить именно сегодня. У тебя найдётся десять минут на звонок?',
      ],
      note:
        'Часть 5 «Создаём пространство». Вместо требования немедленно успокоиться предлагает дать переживанию место, пока человек выбирает следующий шаг.',
      sources: [
        {
          title: 'Пограничное расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/пограничное-расстройство-личности-прл',
          reason:
            'Справочник MSD, раздел «Симптомы». Как в клиническом описании учитывают разные стороны жизни человека, помимо силы чувств.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10786009/',
          title: 'Leichsenring и соавт., 2024 · на английском',
          reason: 'Насколько разным может быть опыт людей с одним диагнозом.',
        },
      ],
    },
    en: {
      title: 'I’d been looking forward to this',
      paragraphs: [
        'All day you’ve been saving up little stories for a friend. An hour before dinner they cancel. Part of you wants to say “Forget it, then.” A moment later you want to call and hear that you still matter. Both feelings can fit into the same minute.',
        'Your friend sees only the message. They might be moving a date in their calendar while you’ve just lost your one chance this week to talk things through. If this is the third cancellation, it may also be time to discuss how you make plans together.',
        'At work, a postponed review can sting after days of preparation. Your reaction might help you spot what mattered. Save the first reply as a draft and add the request you want to make. You can ask for something even while you’re upset.',
      ],
      quotes: [
        'I’m disappointed. I really wanted to talk today. Could you spare ten minutes for a call?',
      ],
      note: 'Part 5, “Making Room”, explores how to make room for feelings while choosing what to do next.',
      sources: [
        {
          title: 'Borderline Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/borderline-personality-disorder-bpd',
          reason: 'MSD Manual, Symptoms. What a clinical assessment considers alongside the intensity of feelings.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10786009/',
          title: 'Leichsenring et al., 2024',
          reason: 'How widely experiences can vary among people with the same diagnosis.',
        },
      ],
    },
  },
  HIS: {
    book: 'share',
    ru: {
      title: 'Ты слышишь, как это было?',
      paragraphs: [
        'Вы уже в третий раз рассказываете друзьям, как чуть не пропустили свой поезд. Каждый раз находится новая деталь. В середине истории кто-то начинает смеяться ещё до развязки, и вы вместе разыгрываете диалог с проводником. Иногда удовольствие именно в том, что история на минуту стала общей.',
        'А теперь представьте, что вы рассказываете о тяжёлом дне. Человек напротив улыбается, потому что вы смешно изображаете начальника. А вам до сих пор обидно. Даже очень выразительный рассказ оставляет место для недоразумения. Можно прямо попросить, чтобы вас выслушали всерьёз.',
        'На работе живая история помогает представить, что происходит с клиентом. Остановитесь после одной сцены и спросите, что они заметили. Возможно, вы обычно заполняете паузы, потому что тишина кажется неловкой. Попробуйте подождать несколько секунд.',
      ],
      quotes: [
        'Я сейчас шучу, а мне правда было тяжело. Можешь ещё немного меня послушать?',
      ],
      note: 'Правило 5 о рассказе. Оставьте одну живую деталь, которая поможет слушателю понять, что произошло.',
      sources: [
        {
          title: 'Истерическое расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/истерическое-расстройство-личности',
          reason:
            'Справочник MSD, раздел «Симптомы». В русском переводе используется исторический термин. По яркой манере говорить нельзя судить об искренности человека.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5507693/',
          title: 'Wilson и соавт., 2017 · на английском',
          reason: 'Почему по отдельной особенности общения трудно различить несколько клинических категорий.',
        },
      ],
    },
    en: {
      title: 'Are you with me?',
      paragraphs: [
        'It’s the third time you’ve told your friends how you almost missed the train. Someone laughs before the punchline and joins in to play the conductor. For a minute the story belongs to everyone. That can be the best part.',
        'Now imagine describing a rough day. Your partner laughs because your impression of your manager is spot on. You still feel hurt. Even an expressive story can leave someone guessing what you need. It’s okay to ask them to take this part seriously.',
        'At work, a vivid story might help people picture a customer’s experience. Pause after one scene and ask what they noticed. If you tend to fill every silence because it feels awkward, give someone a few seconds to answer.',
      ],
      quotes: [
        'I’m joking about it, but it really hurt. Can you listen for a little longer?',
      ],
      note:
        'Rule 5 explores how to tell a story. Pick a detail that helps someone understand what the moment felt like.',
      sources: [
        {
          title: 'Histrionic Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/histrionic-personality-disorder',
          reason:
            'MSD Manual, Symptoms. An expressive way of speaking tells us little about sincerity. The article describes persistent difficulties.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5507693/',
          title: 'Wilson et al., 2017',
          reason: 'Why a single communication habit cannot distinguish between several clinical categories.',
        },
      ],
    },
  },
  NAR: {
    book: 'share',
    ru: {
      title: 'Хочу, чтобы заметили, что именно я сделал',
      paragraphs: [
        'Команду хвалят за презентацию. Приятно. Но именно вы две недели искали ошибку в цифрах, и об этом никто не упомянул. Можно искренне радоваться общему успеху и всё же уйти со встречи с чувством, что вашу часть работы пропустили.',
        'Говорить о своём вкладе полезно. Коллеги узнают, к кому в следующий раз обратиться за такой проверкой. Если в ответ на похвалу другому сразу перечислить свои заслуги, он может услышать, что вы оспариваете его место. Попробуйте дать каждому отдельную фразу и назвать конкретный результат.',
        'Дома бывает похожий момент. Близкий делится хорошей новостью, а вы вдруг вспоминаете, как ждали поздравления на прошлой неделе. Может быть, вы устали оставаться в тени. А может быть, вы просто хотите отпраздновать две хорошие новости. Сначала дайте ему закончить и выберите момент для своей.',
      ],
      quotes: [
        'Как здорово, что у тебя получилось! Давай вечером отметим? Мне тоже есть чем гордиться, хочу тебе рассказать.',
      ],
      note:
        'Правило 3 о небольших публикациях. Покажите фрагмент, которым можно делиться. Объясните свой вклад и упомяните соавторов.',
      sources: [
        {
          title: 'Нарциссическое расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/нарциссическое-расстройство-личности-нрл',
          reason:
            'Справочник MSD, раздел «Симптомы». Чем обычное желание признания отличается от устойчивых трудностей с взаимностью в отношениях.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10187400/',
          title: 'Weinberg и Ronningstam, 2022 · на английском',
          reason:
            'Что известно о проявлениях грандиозности и уязвимости и почему одно не стоит автоматически объяснять другим.',
        },
      ],
    },
    en: {
      title: 'I want my part to be seen',
      paragraphs: [
        'The team gets praise for a presentation. It feels good. Yet you spent two weeks tracking down an error in the figures and nobody mentioned it. You can be proud of the team and feel overlooked at the same time.',
        'Naming your contribution helps people know whom to ask next time. If you list your achievements just as a colleague gets credit, they might hear a challenge. Try giving each person a separate sentence about what they did.',
        'At home, someone’s good news may remind you of the congratulations you hoped for last week. Maybe you’ve felt invisible for a while. Maybe there are simply two things to celebrate. Let them finish and find a moment to share yours.',
      ],
      quotes: [
        'I’m so glad it worked out. Shall we celebrate tonight? I’ve got something I’m proud of that I’d love to tell you about, too.',
      ],
      note:
        'Rule 3 suggests sharing small pieces of your process. Choose something you can share and credit collaborators.',
      sources: [
        {
          title: 'Narcissistic Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/narcissistic-personality-disorder',
          reason:
            'MSD Manual, Symptoms. How wanting recognition differs from persistent difficulties with reciprocity.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10187400/',
          title: 'Weinberg and Ronningstam, 2022',
          reason:
            'What we know about grandiosity and vulnerability, and why one doesn’t necessarily explain the other.',
        },
      ],
    },
  },
  AVD: {
    book: 'stress',
    ru: {
      title: 'Я хотел сказать ещё одну вещь',
      paragraphs: [
        'Вас перебили за ужином. Тема сменилась, и вы уже не уверены, что кому-то интересно окончание истории. Но по дороге домой вы всё ещё мысленно её договариваете. Окружающие могли принять вашу паузу за знак, что вы закончили.',
        'Бывает и иначе. Вы с удовольствием слушали и совсем не хотели брать слово. А если кто-то прежде высмеивал ваши рассказы, выбирать, с кем делиться, бывает разумно. Можно выбирать компанию, где вам дают договорить.',
        'На работе пауза иногда помогает собрать точную формулировку. Труднее, когда встреча за встречей заканчивается раньше, чем вы решаетесь показать идею. Если хочется участвовать, можно написать одному коллеге или заранее попросить ведущего оставить вам минуту.',
      ],
      quotes: [
        'Хочу закончить ту мысль. У меня есть пример, который меняет вывод. Можно добавлю?',
      ],
      note:
        'Часть 4 «Проявляем доброту». Попробуйте обратиться к себе после неловкой паузы так же бережно, как к другу, которого перебили. Упражнение можно делать наедине с собой.',
      sources: [
        {
          title: 'Уклоняющееся расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/уклоняющееся-расстройство-личности',
          reason:
            'Справочник MSD, раздел «Симптомы». В переводе используется слово «уклоняющееся». Статья помогает отличить случайное смущение от повторяющейся потери желанных возможностей.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10543493/',
          title: 'Weme и соавт., 2023 · на английском',
          reason: 'Как люди описывают возможность выбирать и влиять на собственные отношения.',
        },
      ],
    },
    en: {
      title: 'There’s one more thing I wanted to say',
      paragraphs: [
        'Someone cuts in at dinner. The subject changes, and you’re unsure anyone wants to hear the rest. On the way home you’re still finishing the story in your head. Others may have taken your pause to mean you were done.',
        'Sometimes you were happy just listening. And if someone has mocked you before, being selective about whom you tell can make sense. You’re allowed to look for people who let you finish.',
        'At work a pause can help you find the right words. It gets harder if meeting after meeting ends before you share an idea you care about. If you want a turn, choose a way back in that suits you. You could write to one colleague or ask the chair to save a minute for you.',
      ],
      quotes: [
        'I stopped halfway through my point earlier. I have an example that changes the conclusion. Can I add it?',
      ],
      note: 'Part 4, “Being Kind”, may help you respond kindly to yourself after an awkward pause.',
      sources: [
        {
          title: 'Avoidant Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/avoidant-personality-disorder',
          reason:
            'MSD Manual, Symptoms. How occasional embarrassment differs from repeatedly missing out on things you want to do.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10543493/',
          title: 'Weme et al., 2023',
          reason: 'How people describe having a say in what happens in their relationships.',
        },
      ],
    },
  },
  DEP: {
    book: 'stress',
    ru: {
      title: 'Помоги мне подумать',
      paragraphs: [
        'Представьте, что у вас два предложения о работе. Когда вы рассказываете о первом близкому человеку, то уже на третьей фразе слышите, с каким удовольствием говорите о будущих коллегах. Иногда именно в разговоре удаётся понять своё желание.',
        'А собеседник уже составляет таблицу и выбирает за вас. Возможно, он так проявляет заботу. Возможно, вам действительно хотелось на вечер передать ему часть задачи. Можно уточнить, что было бы полезнее сейчас. Проверить расчёты, поделиться опытом или просто побыть рядом.',
        'На работе второе мнение помогает заметить ошибку. Но бывает, что вы уже приняли решение и всё равно ждёте одобрения, потому что несогласие кажется угрозой хорошим отношениям. Для начала выберите один пункт, где у вас есть своё предпочтение. Выскажите его до того, как попросите совета. Вы вправе и передумать.',
      ],
      quotes: [
        'Пока мне ближе первый вариант. Можешь посмотреть со мной на график? Мне важно услышать твои сомнения, а решение я приму завтра.',
      ],
      note:
        'Часть 3 «Действуем согласно своим ценностям». Глава помогает сформулировать, что важно самому человеку в ситуации выбора. Её можно прочитать вместе с тем, у кого вы просите совета.',
      sources: [
        {
          title: 'Зависимое расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/зависимое-расстройство-личности-зрл?ruleredirectid=466',
          reason:
            'Справочник MSD, раздел «Симптомы». Почему важны последствия уступчивости для человека, а количество просьб о помощи мало о них говорит.',
        },
        {
          url: 'https://pubmed.ncbi.nlm.nih.gov/22458867/',
          title: 'Bornstein, 2012 · на английском',
          reason: 'В каких обстоятельствах поддержка других помогает действовать самостоятельно.',
        },
      ],
    },
    en: {
      title: 'Help me think this through',
      paragraphs: [
        'You have two job offers. Three sentences into describing the first one to someone close, you hear how excited you sound about your future colleagues. Sometimes a conversation is how you discover what you want.',
        'The person listening might already be making a spreadsheet and choosing for you. Maybe that’s how they show care. Maybe you’d actually like them to take on part of the task tonight. Tell them what would help most, whether that’s checking the numbers, sharing their experience or keeping you company.',
        'At work, another opinion can catch a mistake. Sometimes you’ve already decided but fear that disagreement might strain the relationship. Try naming one preference before asking for advice. You’re still free to change your mind.',
      ],
      quotes: [
        'I’m leaning towards the first offer. Could we look at the hours together? I’d like to hear your concerns and decide tomorrow.',
      ],
      note: 'Try part 3, “Acting on Your Values”, to put your own priorities into words before asking for advice.',
      sources: [
        {
          title: 'Dependent Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/dependent-personality-disorder',
          reason:
            'MSD Manual, Symptoms. Why the consequences of giving in matter more than how often someone asks for help.',
        },
        {
          url: 'https://pubmed.ncbi.nlm.nih.gov/22458867/',
          title: 'Bornstein, 2012',
          reason: 'When relying on others can help people act on their own decisions.',
        },
      ],
    },
  },
  OBC: {
    book: 'perfect',
    ru: {
      title: 'По чему я узнаю, что работа готова?',
      paragraphs: [
        'Вы собрали вещи по списку и теперь можете спокойно позавтракать перед поездкой. Здорово, когда порядок освобождает время. В другой раз все уже у двери, а вы заново перекладываете чемодан, потому что вещи лежат не так, как вы привыкли. Для вас осталось последнее маленькое дело. Близкие уже волнуются, что вы опоздаете на поезд.',
        'В работе бывает похожий выбор. Проверить цифру, от которой зависит выплата, действительно важно. А стоит ли задерживать черновик ради одинаковых отступов? Если требования к оформлению никто не объяснил, ещё одна проверка может быть способом справиться с неопределённостью.',
        'Попробуйте перед следующей небольшой задачей договориться, какие ошибки изменят результат и что разрешено оставить до второй версии. Там, где проверка обязательна для безопасности, сохраните её полностью.',
      ],
      quotes: [
        'Суммы и даты сверены. Макет пока черновой. Можно я пришлю его сейчас, а оформление закончу после ваших замечаний?',
      ],
      note: 'Глава 1 о принятии неудачи. Какой промах допустим в черновике и что стоит проверить обязательно?',
      sources: [
        {
          title: 'Обсессивно-компульсивное расстройство личности',
          url:
            'https://www.msdmanuals.com/ru/home/психические-расстройства/расстройства-личности/обсессивно-компульсивное-расстройство-личности',
          reason:
            'Справочник MSD, раздел «Симптомы». Обсессивно-компульсивное расстройство личности и ОКР — разные состояния. Любовь к спискам сама по себе не указывает ни на одно из них.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10187387/',
          title: 'Pinto и соавт., 2022 · на английском',
          reason: 'Когда стремление к точности мешает завершать дела и договариваться с близкими.',
        },
      ],
    },
    en: {
      title: 'How will I know when I’m done?',
      paragraphs: [
        'Packing from a list gives you time for breakfast before a trip. That’s a lovely use of a plan. Another morning, everyone is waiting at the door while you rearrange your bag to get things just right. You see one last detail. Your family sees a train they might miss.',
        'At work, a figure that determines someone’s pay deserves a careful check. Does the first draft need perfectly aligned margins too? If nobody spelled out the requirements, you might be checking again to cope with uncertainty.',
        'For a small task, agree in advance which mistakes would change the outcome and what can wait until the next version. Keep all required safety checks in place.',
      ],
      quotes: [
        'I’ve checked the amounts and dates. The layout is still rough. Can I send it now and finish the formatting after your comments?',
      ],
      note: 'Chapter 1 explores how to accept an imperfect attempt. Keep required checks in place.',
      sources: [
        {
          title: 'Obsessive-Compulsive Personality Disorder',
          url:
            'https://www.msdmanuals.com/home/mental-health-disorders/personality-disorders/obsessive-compulsive-personality-disorder',
          reason:
            'MSD Manual, Symptoms. Obsessive-compulsive personality disorder and OCD are distinct conditions. Enjoying lists alone does not indicate either one.',
        },
        {
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10187387/',
          title: 'Pinto et al., 2022',
          reason: 'When striving for precision makes it harder to finish tasks or reach an agreement.',
        },
      ],
    },
  },
}

export function getTraitChapter(code: PersonalityTypeCode, lang: Language) {
  const chapter = chapters[code]
  if (!chapter) { return }
  return { ...chapter[lang], book: books[chapter.book][lang] }
}
