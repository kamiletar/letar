import type { Copy } from './interaction-scenes'
import type { Point } from './model'

interface PatternStory {
  alternative: Copy
  split: { title: Copy; plus: Copy; risk: Copy; step: Copy }
}

export const patternStories: Partial<Record<Point['code'], PatternStory>> = {
  OBC: {
    alternative: [
      'Тщательность может зависеть от цены ошибки в текущих задачах.',
      'How closely people check may depend on the cost of an error in their current tasks.',
    ],
    split: {
      title: ['Разная глубина проверки', 'Different levels of review'],
      plus: [
        'Один подход помогает заметить детали, другой помогает удержать срок.',
        'One approach can catch details while the other helps keep the work on schedule.',
      ],
      risk: [
        'Участники могут в разное время считать результат готовым.',
        'People may consider the work ready at different points.',
      ],
      step: [
        'Для следующей сдачи отдельно согласуйте обязательные проверки и время на дополнительные.',
        'For the next handoff, agree which checks are required and how much time to spend on extras.',
      ],
    },
  },
  HUM: {
    alternative: [
      'На готовность замечать чужие затруднения может влиять текущая загрузка.',
      'Current workload may affect how much attention people can give to others’ difficulties.',
    ],
    split: {
      title: ['Когда предложить помощь', 'When to offer help'],
      plus: [
        'Кто-то может быстрее заметить, где нужна поддержка, а кто-то дать коллеге время справиться самостоятельно.',
        'Some may notice a need for support sooner, while others give colleagues time to try on their own.',
      ],
      risk: [
        'Помощи могут ждать в момент, когда другие ждут явной просьбы.',
        'Some may expect an offer of help while others wait for an explicit request.',
      ],
      step: [
        'На ближайшей задаче договоритесь, как попросить о помощи и как её предложить с возможностью отказаться.',
        'For the next task, agree how to ask for help and how to offer it with room to decline.',
      ],
    },
  },
  ANT: {
    alternative: [
      'Готовность пробовать может зависеть от того, насколько легко отменить последствия в привычной для человека работе.',
      'Willingness to try may depend on how easy it is to undo mistakes in someone’s usual work.',
    ],
    split: {
      title: ['Когда переходить к пробе', 'When to start a trial'],
      plus: [
        'Готовность попробовать даёт ранние данные, а осторожность помогает заранее оценить последствия.',
        'Willingness to try can yield early evidence, while caution can surface possible consequences.',
      ],
      risk: [
        'Одни могут считать пробу обратимой, пока другие уже видят последствия для всей команды.',
        'Some may see a trial as reversible while others already expect consequences for the whole team.',
      ],
      step: [
        'До пробы запишите, кто её остановит и как команда вернёт прежний вариант.',
        'Before the trial, write down who can stop it and how the team will restore the previous version.',
      ],
    },
  },
  KAN: {
    alternative: [
      'Ожидания об участии в решениях могут зависеть от того, как был устроен выбор на прошлых проектах.',
      'Expectations about taking part in decisions may reflect how choices were made on past projects.',
    ],
    split: {
      title: ['Кого ждём перед решением', 'Whose input comes before a decision'],
      plus: [
        'Разные ожидания помогают обсудить, где важно участие всех и какие решения удобнее делегировать.',
        'Different expectations can help clarify which decisions need everyone’s input and which can be delegated.',
      ],
      risk: [
        'Решение может показаться принятым, пока часть команды ещё ждёт возможности высказаться.',
        'A decision may appear settled while some of the team are still waiting to be heard.',
      ],
      step: [
        'Перед следующим решением обозначьте, у кого спросите мнение и кто сделает окончательный выбор.',
        'Before the next decision, agree who will be consulted and who will make the final call.',
      ],
    },
  },
  FAI: {
    alternative: [
      'Доверие к договорённостям может отражать опыт прошлых передач работы.',
      'Trust in agreements may reflect how previous handoffs went.',
    ],
    split: {
      title: ['Когда работа считается переданной', 'When a handoff is complete'],
      plus: [
        'Готовность полагаться на коллег ускоряет передачу, а запрос на подтверждение помогает заметить, что ещё открыто.',
        'Trust can make a handoff quicker, while asking for confirmation can reveal what is still open.',
      ],
      risk: [
        'Отправитель может считать передачу законченной, а получатель ждать подтверждения готовности.',
        'The sender may think the handoff is complete while the recipient is still waiting for confirmation.',
      ],
      step: [
        'В ближайшей передаче отметьте, кто принял работу и какой вопрос ещё требует ответа.',
        'On the next handoff, record who accepted the work and which question still needs an answer.',
      ],
    },
  },
  MAC: {
    alternative: [
      'Опыт переговоров может влиять на то, насколько естественно искать условия и запасные варианты.',
      'Experience with negotiations may affect how readily people look for conditions and fallback options.',
    ],
    split: {
      title: ['Сколько условий обсуждать заранее', 'How many conditions to discuss upfront'],
      plus: [
        'Одни подходы помогают обнаружить скрытые ограничения, другие позволяют быстрее начать с простого варианта.',
        'Some approaches help uncover hidden constraints, while others make it easier to start with a simple option.',
      ],
      risk: [
        'Команда может разойтись в том, насколько окончательной была договорённость.',
        'The team may disagree about how final an agreement was.',
      ],
      step: [
        'Рядом с выбранным вариантом запишите одно условие, при котором понадобится обсуждение заново.',
        'Alongside the chosen option, write down one condition that would reopen the discussion.',
      ],
    },
  },
  NAR: {
    alternative: [
      'Привычка рассказывать о своём вкладе может отражать то, как люди привыкли показывать работу.',
      'Comfort talking about one’s contribution may reflect how people are used to presenting their work.',
    ],
    split: {
      title: ['Как показать вклад каждого', 'How to make everyone’s contribution visible'],
      plus: [
        'Желающие рассказать о результате могут придать ему ясную форму, а остальные могут добавить детали о том, как он получился.',
        'Those keen to present can make the outcome clear, while others can add details about how it came together.',
      ],
      risk: [
        'Публика может приписать весь результат тем, чей вклад легче увидеть.',
        'The audience may credit the whole result to the people whose contributions are most visible.',
      ],
      step: [
        'Перед показом попросите каждого дать одну строку о своей части работы и включите эти строки в материал.',
        'Before presenting, ask each person for one line about their contribution and include those lines in the material.',
      ],
    },
  },
  DIR: {
    alternative: [
      'То, как прямо люди говорят о проблеме, может зависеть от привычного формата обратной связи.',
      'How directly people raise a problem may depend on the feedback format they are used to.',
    ],
    split: {
      title: ['Как прямо обсуждать правки', 'How directly to discuss edits'],
      plus: [
        'Прямой вопрос помогает быстро найти проблему, а более осторожный отклик помогает уточнить контекст.',
        'A direct question can surface a problem quickly, while a more cautious response can clarify the context.',
      ],
      risk: [
        'Резкое замечание может прервать обсуждение, а мягкое может прозвучать как необязательное.',
        'A blunt comment can cut discussion short, while a gentle one may sound optional.',
      ],
      step: [
        'Начните с наблюдаемого факта и просьбы о правке. Выделите время адресату на вопрос или возражение.',
        'Start with an observable fact and a request for a change. Leave the recipient time for a question or objection.',
      ],
    },
  },
  AVD: {
    alternative: [
      'На готовность возражать может влиять то, кто присутствует при обсуждении.',
      'Willingness to raise a concern may depend on who is in the discussion.',
    ],
    split: {
      title: ['Когда удобнее высказать сомнение', 'When it feels easier to raise a concern'],
      plus: [
        'Быстрые ответы помогают начать разбор, а время на обдумывание может добавить важные уточнения.',
        'Early replies can get the discussion started, while time to reflect can bring up important details.',
      ],
      risk: [
        'Выбор могут подтвердить до того, как люди успеют сформулировать сомнения.',
        'The choice may be confirmed before people have time to put their concerns into words.',
      ],
      step: [
        'После обсуждения оставьте короткое окно для письменного возражения до окончательного решения.',
        'After the discussion, leave a short window for written concerns before finalizing the decision.',
      ],
    },
  },
  SZT: {
    alternative: [
      'Интерес к новому способу может зависеть от того, насколько хорошо знаком текущий.',
      'Interest in an alternative may depend on familiarity with the current approach.',
    ],
    split: {
      title: ['Новый вариант или знакомый способ', 'A new option or a familiar method'],
      plus: [
        'Один вариант может открыть новые возможности, а знакомый способ даёт точку сравнения.',
        'An alternative can open up new possibilities, while the familiar method gives a baseline.',
      ],
      risk: [
        'Команда может обсуждать предпочтения, пока оба способа ещё никто не сравнил на одной задаче.',
        'The team may debate preferences before anyone compares the two methods on the same task.',
      ],
      step: [
        'Проверьте оба способа на одном фрагменте с заранее согласованным критерием выбора.',
        'Try both methods on the same small piece of work using a criterion agreed in advance.',
      ],
    },
  },
  INA: {
    alternative: [
      'Различия могут отражать количество текущих задач и частоту внешних прерываний.',
      'Different scores may reflect how many tasks people have and how often they get interrupted.',
    ],
    split: {
      title: ['Что нужно, чтобы вернуться к задаче', 'What helps people resume a task'],
      plus: [
        'Разный опыт переключений помогает найти подсказку для возврата, которая годится и после длинной паузы.',
        'Different experiences of switching tasks can help find a cue that still works after a long pause.',
      ],
      risk: [
        'Информации, которой хватает при короткой паузе, может оказаться мало после нескольких переключений.',
        'Enough context for a short pause may be too little after several interruptions.',
      ],
      step: [
        'В конце общего рабочего отрезка запишите ссылку на текущую версию и первое действие при возврате.',
        'At the end of a shared work session, record the current version and the first action on return.',
      ],
    },
  },
  HYI: {
    alternative: [
      'Частота быстрых реплик может зависеть от формата встречи и числа тем на повестке.',
      'The pace of replies may depend on the meeting format and the number of topics on the agenda.',
    ],
    split: {
      title: ['Как давать слово в быстром обсуждении', 'How to take turns in a fast discussion'],
      plus: [
        'Быстрые идеи помогают находить варианты, а время на ответ даёт возможность их развить.',
        'Quick ideas help create options, while time to respond gives others a chance to develop them.',
      ],
      risk: [
        'Новая мысль может прервать ответ до того, как стал ясен его смысл.',
        'A new idea can interrupt a reply before its point is clear.',
      ],
      step: [
        'Дайте говорящему закончить, а новые идеи записывайте до следующего круга.',
        'Let the speaker finish and write down new ideas for the next round.',
      ],
    },
  },
  PAR: {
    alternative: [
      'Потребность в подтверждении может зависеть от того, насколько надёжны привычные источники.',
      'The need for confirmation may depend on how reliable people’s usual sources are.',
    ],
    split: {
      title: ['На какие сведения можно опереться', 'What information the team can rely on'],
      plus: [
        'Вопросы к источнику помогают заметить неопределённость, а готовность работать с имеющимися сведениями сохраняет темп.',
        'Questions about sources can reveal uncertainty, while using the available information can maintain momentum.',
      ],
      risk: [
        'Разные требования к подтверждению могут оставить команду с несколькими версиями одного факта.',
        'Different expectations for confirmation can leave the team working with competing versions of one fact.',
      ],
      step: [
        'Выберите один спорный факт и вместе назовите источник, по которому его можно сверить.',
        'Choose one disputed fact and agree which source to check it against.',
      ],
    },
  },
  HON: {
    alternative: [
      'Ожидания о справедливом распределении могут меняться с опытом, нагрузкой и ответственностью.',
      'Expectations about fair allocation may vary with experience, workload and responsibility.',
    ],
    split: {
      title: ['Как распределить работу', 'How to divide the work'],
      plus: [
        'Разные взгляды помогают учесть общий принцип распределения и различия в текущей нагрузке.',
        'Different views can help account for both a shared rule and differences in current workload.',
      ],
      risk: [
        'Договорённость может казаться справедливой при разных представлениях о том, что именно должно быть поровну.',
        'An agreement can seem fair while people have different ideas about what should be equal.',
      ],
      step: [
        'До распределения выберите один критерий и проверьте по нему нагрузку каждого.',
        'Before assigning work, choose one criterion and check everyone’s workload against it.',
      ],
    },
  },
}
