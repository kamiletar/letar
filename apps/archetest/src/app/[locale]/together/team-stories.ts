import type { Copy } from './interaction-scenes'
import type { Point } from './model'

interface TeamStory {
  code: Point['code']
  title: Copy
  action: Copy
  phrase: Copy
  shared?: { title: Copy; plus: Copy; risk: Copy; step: Copy }
}

export const teamStories: TeamStory[] = [
  {
    code: 'OBC',
    title: ['Отделить ошибку от вкуса', 'Separate errors from preferences'],
    action: [
      'Перед сдачей назовите две проверки, без которых результат нельзя принять.',
      'Before handing off the work, name two checks it must pass.',
    ],
    phrase: [
      'Сверю цифры с источником и проверю, что файл открывается. Остальные правки вынесем в следующий круг?',
      'I’ll check the figures against the source and make sure the file opens. Can we save other edits for another round?',
    ],
    shared: {
      title: ['Когда закончить проверку', 'When to finish reviewing'],
      plus: [
        'Внимание к деталям может помочь поймать ошибку до сдачи.',
        'Attention to detail can catch errors before handoff.',
      ],
      risk: [
        'После каждой правки может начинаться новый круг сверки.',
        'Every edit could trigger another round of review.',
      ],
      step: [
        'Договоритесь, какие ошибки блокируют сдачу. Остальные отмечайте отдельно.',
        'Agree which issues block handoff. Track the rest separately.',
      ],
    },
  },
  {
    code: 'HUM',
    title: ['Дать место возражениям', 'Make room for concerns'],
    action: [
      'После предложения спросите, кому будет трудно с ним работать, и дайте время ответить.',
      'After a proposal, ask who might struggle with it and give them time to reply.',
    ],
    phrase: [
      'Кому этот вариант добавит работы? Можно дописать возражение на черновике.',
      'Would this option add work for you? You can leave a concern on the draft.',
    ],
    shared: {
      title: ['Помощь без перегруза', 'Helping without taking on too much'],
      plus: [
        'Внимание к коллегам помогает раньше заметить, кто застрял.',
        'Noticing how colleagues are doing can reveal who is stuck.',
      ],
      risk: [
        'Предлагая помощь, можно упустить собственную загрузку или чужое право отказаться.',
        'Offers of help can overlook your workload or someone else’s right to decline.',
      ],
      step: [
        'Каждый называет, что может взять, какую помощь примет и какой предел у нагрузки.',
        'Have each person name what they can take on, which help they would accept and where their limit is.',
      ],
    },
  },
  {
    code: 'ANT',
    title: ['Начать с обратимой пробы', 'Start with a reversible test'],
    action: [
      'Предложите пробу на одном случае и сразу обозначьте, где она закончится.',
      'Suggest a one-case trial and say where it ends.',
    ],
    phrase: [
      'Проверю вариант на копии. После этого вместе решим, менять ли основную версию.',
      'I’ll test it on a copy. Then we can decide together whether to change the main version.',
    ],
    shared: {
      title: ['Граница между пробой и запуском', 'The line between a trial and a rollout'],
      plus: [
        'Готовность попробовать помогает быстро собрать первые данные.',
        'Willingness to try can yield early evidence.',
      ],
      risk: [
        'При быстром старте легко пропустить момент, когда проба становится решением для всех.',
        'A fast start can blur the point where a trial becomes a decision for everyone.',
      ],
      step: [
        'Назовите один объект пробы и то, что проверите перед расширением.',
        'Name one thing to trial and what you will check before expanding it.',
      ],
    },
  },
  {
    code: 'KAN',
    title: ['Уточнить, кто подтверждает решение', 'Clarify who signs off'],
    action: [
      'Разведите подготовку и окончательное решение. Уточните, чьё подтверждение нужно.',
      'Separate preparation from the final decision. Check whose sign-off is needed.',
    ],
    phrase: [
      'Могу собрать варианты. Давайте сейчас решим, кто подтвердит выбор перед отправкой.',
      'I can gather the options. Can we agree now who will sign off before we send it?',
    ],
    shared: {
      title: ['Последнее слово перед отправкой', 'Final approval before sending'],
      plus: [
        'Уважение к выбору даёт каждому возможность повлиять на решение.',
        'Respect for choice gives everyone room to weigh in.',
      ],
      risk: [
        'Если каждый ждёт ответа остальных, готовая работа может остаться в черновиках.',
        'If everyone is waiting to hear from the others, finished work may sit in drafts.',
      ],
      step: [
        'Договоритесь, кто соберёт явные ответы и подтвердит отправку. Запишите, чьё решение ещё нужно.',
        'Agree who will collect explicit replies and confirm the send. Write down any outstanding approvals.',
      ],
    },
  },
  {
    code: 'FAI',
    title: ['Сделать передачу работы видимой', 'Make the handoff visible'],
    action: [
      'После устной договорённости коротко запишите, какую часть берёте и где появится результат.',
      'After a verbal agreement, record what you are taking on and where the result will appear.',
    ],
    phrase: [
      'Я проверю исходные данные и оставлю отметку в черновике, когда закончу.',
      'I’ll check the source data and mark the draft when I’m done.',
    ],
    shared: {
      title: ['Кто проверил исходные данные', 'Who checked the source data'],
      plus: [
        'Взаимное доверие помогает передавать работу с меньшим числом согласований.',
        'Trust lets work move between people with fewer check-ins.',
      ],
      risk: [
        'Общую проверку легко считать законченной, когда каждый рассчитывает на другого.',
        'A shared check can look complete when everyone assumes someone else handled it.',
      ],
      step: [
        'У каждой обязательной проверки укажите исполнителя и место для отметки о результате.',
        'Give each required check an owner and a place to record the result.',
      ],
    },
  },
  {
    code: 'MAC',
    title: ['Открыто назвать условие', 'Make conditions explicit'],
    action: [
      'Если у предложения есть условие или запасной вариант, вынесите его в обсуждение до выбора.',
      'If the proposal has a condition or fallback, raise it before choosing an option.',
    ],
    phrase: [
      'Предлагаю этот вариант, если подтвердится бюджет. Иначе предлагаю сократить объём. Как вам?',
      'I suggest this option if the budget comes through. Otherwise I’d trim the scope. What do you think?',
    ],
    shared: {
      title: ['Условия, которые легко оставить при себе', 'Conditions that may go unspoken'],
      plus: [
        'Внимание к интересам сторон помогает заранее увидеть ограничения и найти запасной план.',
        'Attention to people’s interests can expose constraints and suggest a fallback.',
      ],
      risk: [
        'Общее согласие может скрывать разные предположения о том, при каких условиях договорённость действует.',
        'Apparent agreement can conceal different assumptions about when the deal holds.',
      ],
      step: [
        'До решения каждый называет одно условие, при котором предложит вернуться к обсуждению.',
        'Before deciding, each person names one condition that would make them reopen the discussion.',
      ],
    },
  },
  {
    code: 'NAR',
    title: ['Показать, кто что сделал', 'Show who contributed what'],
    action: [
      'Вместе с результатом назовите конкретный вклад коллег и свой.',
      'When sharing the result, name specific contributions from colleagues and yourself.',
    ],
    phrase: [
      'Я собрал итоговую версию. В ней есть твой пример и проверка цифр, которую сделали вместе.',
      'I pulled the final version together. It includes your example and the figures we checked together.',
    ],
    shared: {
      title: ['Вклад, который остаётся за кадром', 'Work that stays out of sight'],
      plus: [
        'Желание показать результат помогает сделать его заметным для других.',
        'Wanting the outcome to be seen can help the team present it well.',
      ],
      risk: [
        'При показе легко заметить автора выступления и упустить тех, кто готовил материал.',
        'The presenter can be easy to credit while the people who prepared the work go unrecognized.',
      ],
      step: [
        'Возле итогового материала зафиксируйте, кто предложил идею, кто проверил и кто довёл её до результата.',
        'Alongside the final work, record who proposed the idea, who checked it and who brought it to completion.',
      ],
    },
  },
  {
    code: 'DIR',
    title: ['Сказать, что именно мешает', 'Name the specific issue'],
    action: [
      'В правке назовите наблюдаемый факт и предложите одно изменение.',
      'When suggesting an edit, name what you can observe and propose one change.',
    ],
    phrase: [
      'В двух местах указаны разные даты. Давай сверим их с источником и оставим одну.',
      'The dates differ in two places. Let’s check the source and use the right one in both.',
    ],
    shared: {
      title: ['Замечание, после которого можно ответить', 'Feedback that leaves room for a reply'],
      plus: [
        'Прямые замечания могут быстрее вывести спорный вопрос на обсуждение.',
        'Direct comments can bring a disputed point up sooner.',
      ],
      risk: [
        'В быстром обмене замечаниями тишину можно принять за согласие.',
        'In a fast exchange of comments, silence may look like agreement.',
      ],
      step: [
        'На одно замечание дайте время на один ответ. Запишите спорный пункт отдельно до решения.',
        'Give each comment room for one reply. Record unresolved points before deciding.',
      ],
    },
  },
  {
    code: 'AVD',
    title: ['Обозначить паузу в обсуждении', 'Signal a pause in the discussion'],
    action: [
      'Если правка застала врасплох, сообщите, когда сможете к ней вернуться.',
      'If an edit catches you off guard, say when you can come back to it.',
    ],
    phrase: [
      'Мне нужно перечитать этот пункт. Вернусь с предложением перед следующей сверкой.',
      'I need to read this point again. I’ll bring a suggestion to our next review.',
    ],
    shared: {
      title: ['Возражения, которые не прозвучали', 'Concerns that stayed unspoken'],
      plus: [
        'Сдержанность в обратной связи может помочь обдумать формулировку.',
        'Taking care with feedback can give everyone time to choose their words.',
      ],
      risk: [
        'Важное сомнение может остаться невысказанным до самой сдачи.',
        'An important concern may stay unspoken until handoff.',
      ],
      step: [
        'Перед общим обсуждением каждый записывает один пункт для проверки. Затем прочитайте их по очереди.',
        'Before discussing together, have each person write one item they want to check. Read them in turn.',
      ],
    },
  },
  {
    code: 'SZT',
    title: ['Показать новую идею на примере', 'Show the new idea through an example'],
    action: [
      'Покажите альтернативный способ на небольшом фрагменте и сравните с текущим вариантом.',
      'Show an alternative on a small section and compare it with the current version.',
    ],
    phrase: [
      'В копии покажу, как меняется первый экран. Сравним, где понятнее следующий шаг?',
      'I’ll show a different first screen on a copy. Can we compare which makes the next step clearer?',
    ],
  },
  {
    code: 'INA',
    title: ['Оставить точку возврата', 'Leave a place to resume'],
    action: [
      'При переключении задачи оставьте заметку о последнем результате и первом действии после возврата.',
      'When switching tasks, record the last result and the first action to take when you return.',
    ],
    phrase: [
      'Остановились на сверке итогов. Когда вернусь, начну с двух строк, где цифры расходятся.',
      'We stopped at the totals. When I return, I’ll start with the two rows where the figures differ.',
    ],
    shared: {
      title: ['Где продолжить после перерыва', 'Where to resume after an interruption'],
      plus: [
        'Короткая запись позволяет подхватить участок работы у коллеги.',
        'A short note lets a colleague pick up a piece of work.',
      ],
      risk: [
        'При нескольких переключениях следующий шаг легко потерять, особенно если его только проговорили.',
        'With several interruptions, the next step can get lost, especially if it was only said aloud.',
      ],
      step: [
        'При паузе оставляйте на общей задаче последнюю проверенную версию и один следующий шаг.',
        'Before a pause, leave the last checked version and one next step on the shared task.',
      ],
    },
  },
  {
    code: 'HYI',
    title: ['Сохранить идею до своей очереди', 'Save an idea for your turn'],
    action: [
      'Запишите идею одним предложением и дайте коллеге закончить перед тем, как предложить её.',
      'Write the idea in one sentence and let your colleague finish before proposing it.',
    ],
    phrase: [
      'Запишу эту мысль. Закончи, пожалуйста, а потом я покажу вариант на примере.',
      'I’ll write that thought down. Please finish, then I’ll show my option with an example.',
    ],
  },
  {
    code: 'PAR',
    title: ['Указать конкретную проверку', 'Specify what to check'],
    action: [
      'При сомнении назовите, какой факт снимет вопрос и где его можно проверить.',
      'When in doubt, name the fact that would settle it and where to verify it.',
    ],
    phrase: [
      'Хочу убедиться, что у нас последняя версия. Сверим номер с тем, что указано в задаче?',
      'I want to make sure we have the latest version. Can we match its number to the one on the task?',
    ],
  },
  {
    code: 'HON',
    title: ['Согласовать принцип распределения', 'Agree on a rule for dividing work'],
    action: [
      'Предложите явный принцип распределения и спросите, как он сказывается на нагрузке каждого.',
      'Propose a clear principle for dividing the work and ask how it affects everyone’s workload.',
    ],
    phrase: [
      'Давайте сверим время на каждый пункт. Могу взять ещё один, если у меня выйдет меньше.',
      'Let’s estimate the time for each item. I can take another one if my share comes out smaller.',
    ],
  },
]
