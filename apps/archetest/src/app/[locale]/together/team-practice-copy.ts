import type { Copy } from './interaction-scenes'
import type { TeamPattern } from './team-patterns'

export const teamPracticeTitles = {
  tasks: ['Постановка задач', 'Defining tasks'],
  meetings: ['Совещания', 'Meetings'],
  decisions: ['Решения', 'Decisions'],
  feedback: ['Обратная связь', 'Feedback'],
  conflict: ['Разногласия', 'Disagreements'],
  release: ['Выпуск', 'Release'],
} satisfies Record<string, Copy>

type PracticeCopy = {
  id: keyof typeof teamPracticeTitles
  shared?: Copy
  split: Copy
  check: Copy
  sign: Copy
}

export const teamPracticeCopy: Partial<Record<TeamPattern['code'], PracticeCopy>> = {
  INA: {
    id: 'tasks',
    shared: [
      'Добавьте в одну общую задачу поле для возврата. Перед паузой оставляйте ссылку на текущую версию и первый шаг после паузы.',
      'Add a resume note to one shared task. Before a pause, leave the current version and the first step to take on return.',
    ],
    split: [
      'Выберите одну задачу, к которой возвращаются после перерывов. Оставьте в ней текущую версию и следующий шаг. Попросите коллегу подхватить работу по этой записи.',
      'Pick one task people resume after interruptions. Record the current version and next step, then ask a colleague to pick it up using the note.',
    ],
    check: ['Например, после двух возвратов к задаче.', 'For example, after resuming the task twice.'],
    sign: [
      'Участник нашёл актуальную версию и начал следующий шаг по записи в задаче.',
      'A teammate found the current version and started the next step using the task note.',
    ],
  },
  FAI: {
    id: 'tasks',
    shared: [
      'При постановке общей задачи укажите, кто берёт каждую обязательную проверку и где появится отметка о результате.',
      'When defining a shared task, agree who will perform each required check and where they will record the result.',
    ],
    split: [
      'При постановке задачи договоритесь о двух отметках в карточке. Один участник пишет, что передано и что открыто, другой подтверждает получение.',
      'When defining a task, agree on two updates in the task record. One colleague notes what was handed over and what is open, and the other confirms receipt.',
    ],
    check: ['Например, при закрытии следующей общей задачи.', 'For example, when the next shared task closes.'],
    sign: [
      'По карточке видно, какие проверки или шаги передачи завершены.',
      'The task record shows which checks or handoff steps are complete.',
    ],
  },
  HON: {
    id: 'tasks',
    split: [
      'Для одной общей задачи выберите, по чему делите работу, например по времени. Сверьте распределение с текущей загрузкой каждого.',
      'For one shared task, choose a basis for dividing the work, such as estimated hours. Check the split against everyone’s current workload.',
    ],
    check: ['Например, на следующей сверке по этой задаче.', 'For example, at the next check-in on that task.'],
    sign: [
      'В карточке видно, по какому правилу распределили работу и кто ещё может взять её часть.',
      'The task record shows the rule used to divide the work and who has time left for more.',
    ],
  },
  HUM: {
    id: 'meetings',
    shared: [
      'В конце короткой встречи дайте каждому возможность назвать одно затруднение. Если предлагаете помощь, назовите объём, который можете взять.',
      'At the end of a short meeting, give everyone room to name one blocker. When offering help, say how much you can take on.',
    ],
    split: [
      'В конце встречи выделите минуту для просьб и предложений о помощи. Уточняйте, какая помощь пригодится, и оставляйте возможность отказаться.',
      'Save a minute at the end of the meeting for requests and offers of help. Ask what help would be useful and leave room to decline.',
    ],
    check: ['Например, после двух командных встреч.', 'For example, after two team meetings.'],
    sign: [
      'В итогах встречи есть хотя бы одна конкретная просьба и ответ на неё.',
      'The meeting notes include at least one specific request and a response to it.',
    ],
  },
  HYI: {
    id: 'meetings',
    split: [
      'На одном пункте повестки дайте говорящему закончить. Новые идеи записывайте в общий список и прочитайте их перед закрытием пункта.',
      'For one agenda item, let each speaker finish. Put new ideas in a shared list and read them before closing the item.',
    ],
    check: ['Например, сразу после следующей встречи.', 'For example, just after the next meeting.'],
    sign: [
      'В итогах остались как завершённые предложения из обсуждения, так и идеи из списка.',
      'The meeting notes capture both the proposals people finished explaining and the ideas from the list.',
    ],
  },
  KAN: {
    id: 'decisions',
    shared: [
      'Для одного решения запишите, чьё подтверждение нужно и кто сообщит команде итог после получения этих ответов.',
      'For one decision, record whose approval is needed and who will share the outcome once those replies are in.',
    ],
    split: [
      'Перед выбором опишите, у кого соберёте предложения, до какого момента и кто сделает окончательный выбор.',
      'Before choosing, make clear whose input you will seek, when it is due, and who will make the final call.',
    ],
    check: [
      'Например, после одного решения на ближайшей неделе.',
      'For example, after one decision in the coming week.',
    ],
    sign: [
      'По записи видно, какие ответы получены и какое решение команда приняла.',
      'The decision record shows which replies came in and what the team decided.',
    ],
  },
  MAC: {
    id: 'decisions',
    shared: [
      'Перед одним решением предложите каждому назвать условие, которое изменило бы его выбор. Запишите условия вместе с итогом.',
      'Before one decision, invite each person to name a condition that would change their choice. Record those conditions with the outcome.',
    ],
    split: [
      'Выберите один вариант и запишите допущение, которое позволяет начать. Согласуйте, при каком изменении команда снова рассмотрит выбор.',
      'Pick one option and record the assumption that makes it possible to start. Agree what change would make the team revisit the choice.',
    ],
    check: ['Например, через неделю после выбора.', 'For example, one week after the decision.'],
    sign: [
      'В записи есть конкретное условие для повторного обсуждения и видно, наступило ли оно.',
      'The decision record names a specific trigger for reopening the discussion and shows whether it occurred.',
    ],
  },
  SZT: {
    id: 'decisions',
    split: [
      'Выберите один критерий и сравните новый и привычный способы на одном небольшом фрагменте работы. Запишите, что увидели по этому критерию.',
      'Choose one criterion and compare the new and familiar methods on the same small piece of work. Record what you observed against that criterion.',
    ],
    check: [
      'Например, после проб на одном рабочем фрагменте.',
      'For example, after trying both methods on one piece of work.',
    ],
    sign: [
      'В обосновании выбора есть результаты обеих проб по одному критерию.',
      'The reason for the decision includes evidence from both trials against the same criterion.',
    ],
  },
  DIR: {
    id: 'feedback',
    shared: [
      'В одном ревью после замечания выделяйте время на ответ. Спорную правку оставьте открытой, пока коллега ответит или предложит вариант.',
      'During one review, leave time for a reply after each comment. Keep a disputed edit open until your colleague replies or offers an alternative.',
    ],
    split: [
      'Для одного ревью договоритесь о форме замечания из двух частей. Укажите конкретный фрагмент и предложите одну правку. Пригласите коллегу ответить в удобное время до закрытия ревью.',
      'For one review, agree on a two-part comment. Point to a specific passage and suggest one edit. Invite the recipient to reply at a convenient time before the review closes.',
    ],
    check: ['Например, после закрытия одного ревью.', 'For example, after closing one review.'],
    sign: [
      'В обсуждении правки видны замечание, ответ на него и итоговое решение.',
      'The review thread shows the comment, the reply, and the final decision on the edit.',
    ],
  },
  NAR: {
    id: 'feedback',
    shared: [
      'При разборе одной завершённой работы попросите каждого поблагодарить коллегу за конкретный вклад, например за проверку, которая обнаружила ошибку.',
      'When reviewing one completed piece of work, ask each person to thank a teammate for a specific contribution, such as a check that caught an error.',
    ],
    split: [
      'При разборе одной работы предложите каждому устно или письменно назвать конкретную помощь, которую он получил от коллеги.',
      'When reviewing one piece of work, invite everyone to name something a teammate did that helped them, either aloud or in writing.',
    ],
    check: ['Например, на ближайшем разборе результатов.', 'For example, at the next review of completed work.'],
    sign: [
      'В итогах разбора названы конкретные действия людей, помогавших готовить результат.',
      'The review notes name specific actions by people who helped prepare the result.',
    ],
  },
  AVD: {
    id: 'conflict',
    shared: [
      'Перед разбором одного спорного пункта дайте минуту записать сомнения. Прочитайте их по очереди и выберите один пункт, на который ответите первым.',
      'Before discussing one disagreement, give everyone a minute to write down concerns. Read them in turn and pick one to address first.',
    ],
    split: [
      'Если спор застопорился, запишите, по какому пункту разошлись. Назначьте время возврата и оставьте возможность дописать возражение к этому моменту.',
      'If a disagreement stalls, record the point at issue. Agree when to return to it and leave room to add written concerns before then.',
    ],
    check: [
      'Например, при следующем обсуждении спорного пункта.',
      'For example, the next time the disputed point comes up.',
    ],
    sign: [
      'Команда сформулировала конкретное возражение и зафиксировала, что с ним сделает.',
      'The team put a specific concern into words and recorded what it will do about it.',
    ],
  },
  PAR: {
    id: 'conflict',
    split: [
      'Выберите один спорный факт и согласуйте источник, по которому его можно сверить. Запишите результат и оставшиеся вопросы в обсуждении.',
      'Pick one disputed fact and agree which source to check it against. Record the result and any open questions in the discussion.',
    ],
    check: [
      'Например, при возврате к спору после сверки.',
      'For example, when you revisit the disagreement after checking the source.',
    ],
    sign: [
      'В обсуждении появилась одна согласованная формулировка факта со ссылкой на источник.',
      'The discussion now has one agreed statement of the fact with a link to its source.',
    ],
  },
  OBC: {
    id: 'release',
    shared: [
      'Перед одной сдачей перечислите ошибки, которые блокируют выпуск. Остальные замечания записывайте в отдельный список с возможностью вернуться к ним позже.',
      'Before one release, list the errors that would block it. Keep other comments in a separate list the team can revisit later.',
    ],
    split: [
      'Перед одной сдачей вместе выберите обязательные проверки и запишите, когда завершается дополнительная сверка.',
      'Before one release, agree which checks are required and record when the extra review will end.',
    ],
    check: ['Например, на разборе ближайшего выпуска.', 'For example, at the review of the next release.'],
    sign: [
      'В записи о готовности к выпуску есть результат каждой обязательной проверки.',
      'The release readiness record includes the result of every required check.',
    ],
  },
  ANT: {
    id: 'release',
    shared: [
      'Перед выпуском попробуйте изменение на одном ограниченном участке. Запишите, какой результат пробы даст основание расширить выпуск.',
      'Before releasing a change, try it in one limited setting. Write down what result would justify expanding the release.',
    ],
    split: [
      'Перед пробным выпуском договоритесь, кого он затронет, по какому признаку его остановите и как вернёте прежний вариант.',
      'Before a trial release, agree who it will affect, what would make you stop it, and how you will restore the previous version.',
    ],
    check: ['Например, после первого пробного выпуска.', 'For example, after the first trial release.'],
    sign: [
      'В записи о пробе указано, что произошло и почему команда её остановила или расширила.',
      'The trial record shows what happened and why the team stopped or expanded it.',
    ],
  },
}
