import type { Point } from './model'

type Copy = readonly [ru: string, en: string]

export type LeadVoice = {
  why: Copy
  plus: Copy
  risk: Copy
  step: Copy
  phrase: Copy
}

type Direction = {
  manager: LeadVoice
  employee: LeadVoice
  agreement: Copy
}

type LeadScene = {
  id: 'updates' | 'tasks' | 'feedback'
  scales: readonly [Point['code'], Point['code']]
  title: Copy
  forward: Direction
  reverse?: Direction
}

export const leadScenarios: readonly LeadScene[] = [
  {
    id: 'updates',
    scales: ['NAR', 'INA'],
    title: [
      'Когда хочется увидеть ход работы, а от сообщений сбивается фокус',
      'When updates make progress visible but interrupt focus',
    ],
    forward: {
      manager: {
        why: [
          'Возможно, вам важно видеть продвижение и замечать вклад.',
          'Seeing progress and recognising contributions may matter to you.',
        ],
        plus: [
          'Короткий статус поможет вовремя снять препятствие.',
          'A quick update can help you clear a blocker early.',
        ],
        risk: [
          'Если спрашивать о ходе работы вразнобой, коллеге придётся часто переключаться.',
          'Unscheduled check-ins can make your colleague switch tasks repeatedly.',
        ],
        step: [
          'Назначьте одну сверку и скажите, о чём нужно сообщать сразу.',
          'Set one check-in and name what needs your attention sooner.',
        ],
        phrase: [
          'Давайте сверимся после черновика. Если без моего решения дальше никак, напишите сразу.',
          'Let’s check in after the draft. If you’re blocked on a decision from me, message me right away.',
        ],
      },
      employee: {
        why: [
          'В ответах заметны трудности с удержанием внимания. Возможно, после сообщения вам нужно время вернуться к задаче.',
          'Your answers indicate some difficulty staying focused. A message may make it harder to pick up where you left off.',
        ],
        plus: [
          'Рабочий отрезок без сообщений поможет довести кусок задачи до черновика.',
          'An uninterrupted work block can give you time to get to a draft.',
        ],
        risk: [
          'Без запланированной сверки ход работы и препятствия могут остаться незаметными.',
          'Without a check-in, progress and blockers can go unnoticed.',
        ],
        step: [
          'Назовите момент, когда покажете результат, и сразу сообщите о блокере.',
          'Say when you can show progress and flag blockers as soon as they arise.',
        ],
        phrase: [
          'Я пришлю черновик к сверке. Если застряну и понадобится ваше решение, напишу раньше.',
          'I’ll send a draft for our check-in. If I hit a blocker that needs your decision, I’ll reach out sooner.',
        ],
      },
      agreement: [
        'На ближайшую задачу назначьте одну сверку черновика. До неё пишите друг другу, если работа остановилась и нужно решение.',
        'For the next task, schedule one draft check-in. Until then, message each other if work is blocked and a decision is needed.',
      ],
    },
    reverse: {
      manager: {
        why: [
          'В ответах заметны трудности с удержанием внимания. Несколько параллельных статусов могут дробить и ваш рабочий день.',
          'Your answers indicate some difficulty staying focused. Updates across several threads may fragment your workday too.',
        ],
        plus: [
          'Статусы в одном месте помогут заметить результат и спокойно ответить.',
          'Updates in one place can make it easier to notice the result and give it your attention.',
        ],
        risk: [
          'Если статус затеряется, коллеге придётся догадываться, виден ли вклад.',
          'If an update gets buried, your colleague may be left wondering if you saw what they delivered.',
        ],
        step: [
          'Укажите, где оставить результат и когда вы его посмотрите.',
          'Say where to post the result and when you’ll check it.',
        ],
        phrase: [
          'Оставьте результат в задаче. На сверке скажу, что беру дальше и где нужна помощь.',
          'Post the result in the task. At our check-in, I’ll say what we’ll use and where I can help.',
        ],
      },
      employee: {
        why: [
          'Возможно, вам важно понимать, что результат и вложенные усилия замечены.',
          'It may matter to you that your work and the effort behind it are seen.',
        ],
        plus: [
          'Явно описанный результат упрощает обсуждение вашего вклада.',
          'Making the result visible gives you both something concrete to discuss.',
        ],
        risk: [
          'Пауза в ответе может вызвать неопределённость и привести к повторным сообщениям.',
          'A delayed reply can create uncertainty and prompt repeat messages.',
        ],
        step: [
          'Оставьте результат в задаче и попросите подтвердить следующий шаг на сверке.',
          'Post the result in the task and ask to confirm the next step at the check-in.',
        ],
        phrase: [
          'В задаче лежит готовый вариант. На сверке подтвердим, можно ли его брать в работу?',
          'The finished version is in the task. Can we confirm at our check-in whether it’s ready to use?',
        ],
      },
      agreement: [
        'Оставляйте результат и один вопрос в карточке задачи. На сверке руководитель подтверждает, что увидел, и называет следующий шаг.',
        'Post the result and one question in the task. At the check-in, the manager acknowledges it and names the next step.',
      ],
    },
  },
  {
    id: 'tasks',
    scales: ['MAC', 'OBC'],
    title: [
      'Приоритеты меняются, критерии сдачи остаются неясными',
      'Priorities change while the finish line stays unclear',
    ],
    forward: {
      manager: {
        why: [
          'Возможно, вы быстрее видите, какой результат сейчас даст больше пользы.',
          'You may quickly spot which result would be most useful right now.',
        ],
        plus: [
          'Можно вовремя сузить задачу, когда появляется более срочное дело.',
          'You can narrow the scope when something more urgent comes up.',
        ],
        risk: [
          'При смене приоритета коллеге может быть непонятно, что уже достаточно хорошо.',
          'When priorities change, your colleague may no longer know what counts as good enough.',
        ],
        step: [
          'Назовите обязательный результат и прямо отложите остальное.',
          'State the required outcome and explicitly defer the rest.',
        ],
        phrase: [
          'Для сдачи нужна рабочая таблица с итогами. Оформление отложим до следующей версии.',
          'A working table with the totals is enough to deliver. We’ll leave formatting for the next version.',
        ],
      },
      employee: {
        why: [
          'Возможно, вам проще начать работу, когда понятно, как будет выглядеть готовый результат.',
          'It may be easier to start when you know what finished looks like.',
        ],
        plus: [
          'Ваши вопросы помогут заранее заметить недостающий критерий.',
          'Your questions can uncover a missing requirement early.',
        ],
        risk: [
          'Можно доводить до конца часть работы, которая уже выпала из приоритета.',
          'You could spend time polishing work that has dropped out of scope.',
        ],
        step: [
          'Повторите критерий сдачи и покажите короткий образец перед полной сборкой.',
          'Repeat the acceptance criterion and share a small sample before doing the whole job.',
        ],
        phrase: [
          'Правильно понимаю, достаточно итогов в таблице? Покажу пару строк, прежде чем собирать остальное.',
          'Am I right that the table just needs the totals? I’ll show a couple of rows before building the whole thing.',
        ],
      },
      agreement: [
        'В карточке ближайшей задачи запишите критерий сдачи и то, что можно отложить. При смене приоритета обновите обе строки до продолжения работы.',
        'In the next task, write down what counts as done and what can wait. If priorities shift, update both lines before work resumes.',
      ],
    },
    reverse: {
      manager: {
        why: [
          'Возможно, вы хотите заранее обозначить, какой результат сможете принять.',
          'You may want to be clear up front about the result you can accept.',
        ],
        plus: [
          'Явные критерии дают коллеге пространство самому выбрать подход.',
          'Clear criteria give your colleague room to choose an approach.',
        ],
        risk: [
          'Если сделать обязательным каждый пункт, будет сложнее предложить путь короче.',
          'If every item is mandatory, it becomes harder to suggest a simpler route.',
        ],
        step: [
          'Выделите критерий, который нельзя убрать, и оставьте способ выполнения открытым.',
          'Name the one requirement that must stay and leave the method open.',
        ],
        phrase: [
          'Важно, чтобы итог можно было перепроверить. Если есть способ короче, покажите, как он это обеспечивает.',
          'We need to be able to verify the result. If there’s a shorter route, show me how it meets that requirement.',
        ],
      },
      employee: {
        why: [
          'Возможно, вы быстро видите способ получить нужный результат с меньшими затратами.',
          'You may quickly see a way to get the required result with less effort.',
        ],
        plus: [
          'Другой способ может освободить время для следующего приоритета.',
          'A different approach can free time for the next priority.',
        ],
        risk: [
          'Если изменить способ без сверки, может потеряться условие, важное для приёмки.',
          'Changing the approach without checking can drop a requirement that matters for acceptance.',
        ],
        step: [
          'Принесите альтернативу с коротким примером проверки результата.',
          'Bring an alternative with a simple example of how to verify the result.',
        ],
        phrase: [
          'Можно использовать готовую выгрузку. Покажу, как сверить итог, прежде чем менять подход.',
          'We could use the existing export. I’ll show how to verify the result before changing course.',
        ],
      },
      agreement: [
        'Зафиксируйте одно обязательное условие. До смены подхода сотрудник показывает короткую проверку, а руководитель подтверждает, что условие соблюдено.',
        'Agree on one essential requirement. Before changing the approach, the employee shows a quick check and the manager confirms the requirement is met.',
      ],
    },
  },
  {
    id: 'tasks',
    scales: ['KAN', 'KAN'],
    title: [
      'Когда оба держатся договорённости, а условия меняются',
      'When both of you keep to an agreement and the situation changes',
    ],
    forward: {
      manager: {
        why: [
          'Возможно, вам важно, чтобы правила оставались понятными при изменении задачи.',
          'It may matter to you that the rules stay clear when a task changes.',
        ],
        plus: [
          'Ясное объяснение правки помогает сохранить предсказуемость.',
          'Explaining the change keeps the process predictable.',
        ],
        risk: [
          'Молчаливое исключение оставляет непонятным, действует ли прежнее правило дальше.',
          'An unspoken exception makes it unclear whether the old rule still applies.',
        ],
        step: [
          'Отдельно назовите исключение и момент, когда пересмотрите его.',
          'Name the exception and when you’ll review it.',
        ],
        phrase: [
          'Для этой задачи меняем порядок проверки. На разборе решим, оставлять ли его для следующих.',
          'We’re changing the review order for this task. At the debrief, we’ll decide whether to keep it for future work.',
        ],
      },
      employee: {
        why: [
          'Возможно, для вас важно выполнить то, о чём договорились.',
          'Keeping to what you agreed may matter to you.',
        ],
        plus: [
          'Вы можете заметить, где новое условие конфликтует со старым обещанием.',
          'You can spot where a new requirement conflicts with an existing commitment.',
        ],
        risk: [
          'Из-за двух противоречащих условий работа может остановиться.',
          'Conflicting requirements can bring the work to a halt.',
        ],
        step: [
          'Покажите, какие условия конфликтуют, и уточните порядок действий.',
          'Point out the conflicting requirements and ask which to follow.',
        ],
        phrase: [
          'Новая проверка меняет согласованный порядок. По этой задаче действуем по новому варианту?',
          'The new review changes the order we agreed on. Should I use the new order for this task?',
        ],
      },
      agreement: [
        'В задаче запишите исключение, его причину и момент пересмотра. Оба проверьте запись перед тем, как продолжить.',
        'Record the exception, why it was made and when you’ll review it. Both of you check the note before work continues.',
      ],
    },
  },
  {
    id: 'feedback',
    scales: ['DIR', 'AVD'],
    title: ['Прямое замечание и пауза перед ответом', 'Direct feedback and a pause before replying'],
    forward: {
      manager: {
        why: [
          'Возможно, вам проще сразу назвать, что в работе нужно поправить.',
          'It may be easier for you to say straight away what needs to change.',
        ],
        plus: [
          'Одно конкретное замечание помогает начать правку.',
          'One actionable comment gives your colleague a place to start.',
        ],
        risk: [
          'Общую оценку всей работы сложно превратить в понятный следующий шаг.',
          'A broad judgment about the whole piece is hard to turn into a next step.',
        ],
        step: [
          'Назовите один фрагмент, правку и время для уточнений.',
          'Point to one part, name the change and leave time for questions.',
        ],
        phrase: [
          'Во втором абзаце не хватает примера. Посмотрите спокойно, затем обсудим вопросы.',
          'The second paragraph could use an example. Take a look, and we can talk through any questions afterward.',
        ],
      },
      employee: {
        why: [
          'Возможно, вам нужно время, чтобы разобраться в замечании перед ответом.',
          'You may need time to make sense of a comment before replying.',
        ],
        plus: [
          'Пауза позволит сформулировать конкретный вопрос.',
          'A pause can help you put together a specific question.',
        ],
        risk: [
          'Пока ответа нет, непонятно, получили ли вы замечание и можно ли двигаться дальше.',
          'Until there’s a reply, it may be unclear whether you saw the comment and can move forward.',
        ],
        step: [
          'Подтвердите получение и назовите, когда вернётесь с вопросом или правкой.',
          'Acknowledge the comment and say when you’ll return with a question or revision.',
        ],
        phrase: [
          'Замечание вижу. Посмотрю, какой пример подходит, и напишу после обеда.',
          'I saw the comment. I’ll look for a fitting example and get back to you after lunch.',
        ],
      },
      agreement: [
        'На следующем черновике оставьте одно обязательное замечание к конкретному месту. Сотрудник подтверждает получение и называет время ответа.',
        'On the next draft, leave one required change tied to a specific passage. The employee acknowledges it and says when they’ll respond.',
      ],
    },
    reverse: {
      manager: {
        why: [
          'Возможно, для ответа на прямую критику вам удобно взять паузу.',
          'You may prefer some time before responding to direct criticism.',
        ],
        plus: [
          'Пауза поможет вернуться к сути замечания и принять решение.',
          'A pause can help you get back to the issue and make a considered decision.',
        ],
        risk: [
          'Если разговор затихнет, коллеге будет сложнее поднимать похожие проблемы.',
          'If the conversation goes quiet, your colleague may find it harder to raise similar issues again.',
        ],
        step: [
          'Поблагодарите за конкретный пример и назначьте время для ответа.',
          'Thank your colleague for the specific example and say when you’ll reply.',
        ],
        phrase: [
          'Спасибо, вижу проблему. Проверю этот случай и вернусь с ответом завтра утром.',
          'Thanks, I see the issue. I’ll check that case and get back to you tomorrow morning.',
        ],
      },
      employee: {
        why: [
          'Возможно, вам проще прямо назвать, что мешает работе.',
          'It may feel natural for you to say directly what is getting in the way.',
        ],
        plus: [
          'Конкретный пример даёт руководителю возможность устранить препятствие.',
          'A concrete example gives your manager a chance to remove the obstacle.',
        ],
        risk: [
          'Оценка решения без примера может заслонить рабочую проблему.',
          'A judgment without an example may obscure the actual problem.',
        ],
        step: [
          'Опишите один случай и спросите, когда можно обсудить решение.',
          'Describe one instance and ask when you can talk through a solution.',
        ],
        phrase: [
          'Вчера согласование задержало отправку. Можем обсудить, кто подхватит его, когда вас нет?',
          'Approval held up yesterday’s handoff. Can we discuss who can cover it when you’re out?',
        ],
      },
      agreement: [
        'Сотрудник приносит один пример и описывает влияние на работу. Руководитель подтверждает, что услышал проблему, и возвращается с решением или уточнением к согласованному времени.',
        'The employee brings one example and explains its impact on the work. The manager acknowledges the issue and returns with a decision or a question at the agreed time.',
      ],
    },
  },
]
