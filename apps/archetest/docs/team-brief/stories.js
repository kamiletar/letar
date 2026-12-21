// Порядок фраз в каждом сюжете соответствует шкалам правила, а не людям или должностям.
globalThis.teamCopy = {
  cues: {
    AVD: ['чувствительность к оценке', 'sensitivity to criticism'],
    DIR: ['прямота', 'directness'],
    FAI: ['доверие к людям', 'trust in others'],
    MAC: ['расчёт чужих реакций', 'anticipating reactions'],
    KAN: ['уважение выбора', 'respect for choice'],
    ANT: ['готовность рисковать', 'risk taking'],
    OBC: ['внимание к деталям', 'attention to detail'],
    HYI: ['трудности с ожиданием', 'difficulty waiting'],
    HUM: ['забота о других', 'care for others'],
    NAR: ['значимость признания', 'need for recognition'],
    SZD: ['потребность в уединении', 'need for solitude'],
    HIS: ['выразительность', 'expressiveness'],
  },
  members: {
    ira: [['Ира', 'Ira'], ['дизайн', 'design']],
    mia: [['Мия', 'Mia'], ['текст', 'copy']],
    lev: [['Лев', 'Lev'], ['координация', 'coordination']],
  },
  steps: {
    OBC: {
      title: ['Отделить ошибку от вкуса', 'Separate errors from preferences'],
      action: [
        'До обсуждения отметьте на макете две вещи, которые нужно проверить перед печатью. Остальное можно отложить.',
        'Before the review, mark two things to check before printing. Other changes can wait.',
      ],
      line: [
        '«Сверю дату и адрес. Цвет фона пока оставим открытым».',
        '“I’ll check the date and venue. We can decide on the background later.”',
      ],
    },
    HUM: {
      title: ['Дать место возражениям', 'Make room for concerns'],
      action: [
        'Если после правки кто-то замолчал, оставьте возможность ответить письменно. Уточните, чьё мнение ещё нужно услышать.',
        'If someone falls quiet after an edit, leave room for a written reply. Check whose views are still missing.',
      ],
      line: [
        '«Если хочешь оставить первый вариант, напиши прямо на макете. Я прочту до отправки».',
        '“If you prefer the first version, leave a note on the draft. I’ll read it before we send it.”',
      ],
    },
    ANT: {
      title: ['Устроить пробу без риска для тиража', 'Test before committing to a print run'],
      action: [
        'Предложите обратимый шаг. Зафиксируйте, когда остановитесь и какое решение останется за всей командой.',
        'Suggest a reversible step. Say where you will stop and which decision still belongs to the team.',
      ],
      line: [
        '«Напечатаю один образец. Тираж подождёт, пока вместе посмотрим на результат».',
        '“I’ll get one proof printed. The full run can wait until we’ve seen it together.”',
      ],
    },
  },
  blind: {
    KAN: {
      title: ['Последнее слово перед печатью', 'Final approval for print'],
      why: [
        'Все трое могут ценить право каждого решать за себя. Если каждый ждёт явного согласия остальных, готовая афиша может так и остаться в чате.',
        'All three may value each person’s right to choose. If everyone waits for the others to explicitly agree, a finished poster may never leave the chat.',
      ],
      pair: [
        'Обоим может быть важно оставить решение другому. Это помогает избежать давления, но финальное «отправляем» может так и не прозвучать.',
        'Both may want to leave the choice to the other. That can reduce pressure but leave the final go-ahead unspoken.',
      ],
      action: [
        'Назовите того, кто соберёт явные ответы и отправит файл. Если кто-то промолчал, запишите, чьего ответа ждёте.',
        'Choose who will collect explicit replies and send the file. If someone stays silent, record whose reply is missing.',
      ],
    },
    OBC: {
      title: ['Когда остановить проверку?', 'When should the review end?'],
      why: [
        'Общая тщательность помогает заметить ошибки. Есть риск, что после каждого исправления начнётся ещё один круг проверки.',
        'Shared attention to detail helps catch errors. Each fix could also trigger another round of review.',
      ],
      action: [
        'Перед финальной сверкой запишите, какие ошибки действительно останавливают печать.',
        'Before the last review, list the errors that would actually stop the print run.',
      ],
    },
    FAI: {
      title: ['Кто проверил дату?', 'Who checked the date?'],
      why: [
        'Взаимное доверие ускоряет работу. Но каждый может решить, что дату уже сверил кто-то другой.',
        'Trust can speed things up. Each person might assume someone else has checked the date.',
      ],
      action: [
        'Пусть тот, кто сверил дату с программой, оставит отметку в макете.',
        'Ask whoever checked the date against the programme to mark it on the draft.',
      ],
    },
  },
  stories: {
    critique: {
      title: ['Прямая правка и пауза', 'Direct feedback and a pause'],
      plus: [
        'Если замечание конкретное, проще сосредоточиться на одной правке и сохранить замысел.',
        'A specific comment makes it easier to fix one thing while keeping the original idea.',
      ],
      risk: [
        'Резкая реплика может прервать обсуждение. Тот, кто дал обратную связь, рискует принять паузу за согласие.',
        'A blunt comment can cut the conversation short. The person giving feedback may mistake silence for agreement.',
      ],
      first: [
        '«Я прочту ещё раз и вернусь с ответом до следующей сверки».',
        '“I’ll read it again and get back to you before our next review.”',
      ],
      second: [
        '«Мне трудно прочитать дату. Остальное можно оставить. Если удобнее, ответь в комментариях».',
        '“I’m having trouble reading the date. The rest can stay. Feel free to reply in the comments.”',
      ],
    },
    plan: {
      title: ['Доверие и запасной план', 'Trust and a backup plan'],
      plus: [
        'Можно быстро начать работу и заранее найти запасную типографию.',
        'You can get started quickly and arrange a second printer in advance.',
      ],
      risk: [
        'Если обсудить запасной вариант вскользь, один может принять его за решение, а другой продолжит ждать подтверждения.',
        'One person might treat the fallback as final while the other is still waiting for confirmation.',
      ],
      first: [
        '«Пока отправляю макет только в первую типографию. Всё верно?»',
        '“For now I’ll send the file only to the first printer. Is that right?”',
      ],
      second: [
        '«Запасной вариант понадобится, только если нам откажут. Перед сменой типографии я напишу».',
        '“We’ll only need the backup if they say no. I’ll check in before switching printers.”',
      ],
    },
    choice: {
      title: ['Быстрый старт и право на выбор', 'Momentum and the right to choose'],
      plus: [
        'Один может напомнить о границах решения, другой предложить быстрый эксперимент.',
        'One person can clarify the limits of a decision while the other suggests a quick test.',
      ],
      risk: [
        'Пробную печать легко принять за запуск всего тиража. Срочность может помешать возразить.',
        'A test print might sound like a full order. Urgency can make it harder to object.',
      ],
      first: [
        '«Я за пробу. Прежде чем платить за тираж, давайте сверим бюджет».',
        '“A proof sounds good. Let’s review the budget before paying for the full run.”',
      ],
      second: [
        '«Закажу один лист, только если вы согласны. У нас ещё есть время передумать».',
        '“I’ll order one sheet if you agree. There’s still time to change our minds.”',
      ],
    },
    pace: {
      title: ['Новая идея перед отправкой', 'A late idea'],
      plus: ['Свежую идею можно быстро проверить на копии макета.', 'A new idea can be tested quickly on a copy.'],
      risk: ['Поздняя правка может обнулить финальную проверку.', 'A late edit could undo the final checks.'],
      first: ['«Сверю текст на основной версии».', '“I’ll check the copy on our main version.”'],
      second: ['«Покажу другой заголовок в копии».', '“I’ll try another headline on a copy.”'],
    },
    support: {
      title: ['Помощь и авторство', 'Help and credit'],
      plus: [
        'Можно поддержать автора, отметив конкретную удачную деталь.',
        'Pointing out one detail that works can encourage the author.',
      ],
      risk: [
        'Если сразу приняться исправлять чужую работу, вклад автора легко потерять из виду.',
        'Editing someone else’s work right away may hide their contribution.',
      ],
      first: [
        '«Мне нравится композиция. Подсказать, как выделить дату?»',
        '“I like the layout. Would you like a suggestion on the date?”',
      ],
      second: [
        '«Мне важно сохранить композицию. Давай вместе посмотрим на дату».',
        '“I’d like to keep the layout. Let’s look at the date together.”',
      ],
    },
    space: {
      title: ['Тишина и живой обмен', 'Quiet time and discussion'],
      plus: [
        'Идеи с обсуждения можно развить за один спокойный подход к макету.',
        'Ideas from a discussion can grow during a quiet design session.',
      ],
      risk: [
        'Частые уточнения могут сбить ход работы, а молчание может показаться потерей интереса.',
        'Frequent questions can break concentration, while silence can look like a lack of interest.',
      ],
      first: ['«Закончу эскиз и покажу, что получилось».', '“I’ll finish this sketch and show you how it turned out.”'],
      second: [
        '«Соберу идеи в одну заметку. Обсудим после эскиза».',
        '“I’ll put the ideas in one note. Let’s talk after the sketch.”',
      ],
    },
  },
}
