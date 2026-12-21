import type { Copy, Theme } from './interaction-scenes'
import { analyse } from './interactions'
import { analyseLeadership } from './lead-analysis'
import type { Point } from './model'
import type { TeamMember } from './team-analysis'

export type ScenarioRole = 'partner' | 'mentor' | 'manager'

type RoleCopy = {
  title: string
  plus: string
  risk: string
  mine: string
  peer: string
}

type RoleReading = RoleCopy & { selfPoint: Point; peerPoint: Point }

// Тема парного разбора подсказывает, какой навык можно разобрать вместе с наставником.
const mentoring: Record<Theme, Record<keyof RoleCopy, Copy>> = {
  feedback: {
    title: ['Разбор одного примера', 'Learning from one example'],
    plus: [
      'Разбор одного замечания может дать приём, который получится повторить самостоятельно.',
      'Working through one comment can give you a technique to use on your own.',
    ],
    risk: [
      'Если наставник сам внесёт все правки, может остаться неясно, как применить приём в другой задаче.',
      'If the mentor makes every edit, it may be hard to apply the technique to a different task.',
    ],
    mine: [
      'Принесите один фрагмент с вопросом и попробуйте применить совет на соседнем фрагменте.',
      'Bring one passage and a question, then try applying the advice to another passage.',
    ],
    peer: [
      'Объясните одну правку на примере и оставьте время, чтобы коллега попробовал сам.',
      'Explain one edit with an example and give your colleague time to try it on their own.',
    ],
  },
  decision: {
    title: ['Как выбирать подход самостоятельно', 'Learning to choose an approach'],
    plus: [
      'Если обсудить два подхода, проще заметить, в каких условиях подходит каждый.',
      'Comparing two approaches can reveal when each one is useful.',
    ],
    risk: [
      'Готовый ответ может сэкономить время сейчас, а при следующем похожем выборе снова понадобится помощь.',
      'A ready-made answer can save time now and leave you needing help with the same decision next time.',
    ],
    mine: [
      'Принесите два варианта и объясните, какой вы бы попробовали первым.',
      'Bring two options and explain which you would try first.',
    ],
    peer: [
      'Назовите условие, от которого зависит выбор, и предложите коллеге проверить его на примере.',
      'Name one condition that affects the choice and invite your colleague to test it on an example.',
    ],
  },
  pace: {
    title: ['Навык по шагам', 'Practising one step at a time'],
    plus: [
      'На короткой пробе проще увидеть, какой шаг уже получается и где пригодится подсказка.',
      'A short trial can show which step already works and where a hint would help.',
    ],
    risk: [
      'Если разбирать всю задачу сразу, может быть трудно понять, какой шаг стоит повторить.',
      'Reviewing the whole task at once can make it hard to see which step is worth practising again.',
    ],
    mine: [
      'Выполните один шаг и отметьте место, где пришлось остановиться или вернуться назад.',
      'Try one step and note where you had to stop or go back.',
    ],
    peer: [
      'Покажите одну проверку и попросите повторить её на другом небольшом примере.',
      'Demonstrate one check and ask your colleague to repeat it on a different small example.',
    ],
  },
  contact: {
    title: ['Когда обращаться за подсказкой', 'When to ask for a hint'],
    plus: [
      'Разбор в заранее оговорённый момент может упростить разговор о точке, где работа встала.',
      'An agreed check-in can make it easier to discuss where the work got stuck.',
    ],
    risk: [
      'Если ждать, пока будет готов весь результат, может потеряться вопрос, на котором стоит учиться.',
      'Waiting until the work is finished can hide the question that matters for learning.',
    ],
    mine: [
      'Запишите, что уже попробовали и на каком шаге нужна подсказка.',
      'Write down what you tried and where you need a hint.',
    ],
    peer: [
      'Договоритесь, когда сверитесь, и предложите одну подсказку к этому шагу.',
      'Agree on a time to check in and offer one hint for that step.',
    ],
  },
  space: {
    title: ['Время на самостоятельную пробу', 'Time to try on your own'],
    plus: [
      'Когда есть время на свою попытку, на разборе можно обсудить конкретный вопрос по работе.',
      'Time for an independent attempt gives you a concrete question to discuss at the review.',
    ],
    risk: [
      'Если разбирать каждый шаг на ходу, будет труднее проверить, какой приём уже получается без подсказки.',
      'Reviewing every step as it happens can make it harder to tell what you can already do independently.',
    ],
    mine: [
      'Выберите небольшой фрагмент для самостоятельной пробы и принесите его на разбор.',
      'Choose a small piece to try on your own and bring it to the review.',
    ],
    peer: [
      'Предложите пример для старта и согласуйте, когда вместе посмотрите попытку.',
      'Offer an example to start from and agree on when to review the attempt together.',
    ],
  },
  trust: {
    title: ['Как проверить совет на практике', 'Testing advice in practice'],
    plus: [
      'Ясное объяснение, где приём срабатывает, помогает осознанно перенести его на свою задачу.',
      'Knowing where a technique works can help you apply it deliberately to your own task.',
    ],
    risk: [
      'Если перенести совет целиком, можно упустить условие, от которого зависел исходный пример.',
      'Copying advice as given can hide a condition that mattered in the original example.',
    ],
    mine: [
      'Возьмите один совет и предложите небольшой способ проверить, подходит ли он для вашей задачи.',
      'Choose one suggestion and propose a small way to test whether it fits your task.',
    ],
    peer: [
      'Покажите, в каких условиях вы применяете этот приём и по чему судите о результате.',
      'Show when you use the technique and how you tell whether it worked.',
    ],
  },
}

function validScores({ scores }: TeamMember) {
  return scores.filter(({ score }) => Number.isFinite(score) && score >= 0 && score <= 100)
}

export function teamRole(self: TeamMember, peer: TeamMember, role: ScenarioRole, lang: string): RoleReading | null {
  const mine = validScores(self)
  const theirs = validScores(peer)
  const language = lang === 'ru' ? 0 : 1

  if (role === 'manager') {
    const [reading] = analyseLeadership(mine, theirs, 'employee')
    const direction = reading && (reading.forward ? reading.scene.forward : reading.scene.reverse)
    if (!direction) {
      return null
    }
    return {
      title: reading.scene.title[language],
      plus: direction.employee.plus[language],
      risk: direction.employee.risk[language],
      mine: direction.employee.step[language],
      peer: direction.manager.step[language],
      selfPoint: reading.employee,
      peerPoint: reading.manager,
    }
  }

  const [insight] = analyse(mine, theirs, 'work', lang)
  if (!insight) {
    return null
  }
  const points = { selfPoint: insight.left, peerPoint: insight.right }

  if (role === 'mentor') {
    const copy = mentoring[insight.theme]
    return {
      ...points,
      title: copy.title[language],
      plus: copy.plus[language],
      risk: copy.risk[language],
      mine: copy.mine[language],
      peer: copy.peer[language],
    }
  }

  // В этом сравнении видны только две шкалы, поэтому берём совет без дополнительных оснований.
  const [core] = insight.extraLeft || insight.extraRight
    ? analyse([insight.left], [insight.right], 'work', lang)
    : [insight]
  if (!core) {
    return null
  }
  return {
    ...points,
    title: core.title,
    plus: core.plus,
    risk: core.risk,
    mine: core.mine,
    peer: core.theirs,
  }
}
