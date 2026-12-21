import type { InstructionResponse } from '../_lib/instruction-store'
import type { Kind } from './model'
import { useCopy } from './ui'

interface Props {
  kind: Kind
  name: string
  host: boolean
  shared: Extract<InstructionResponse, { status: 'read' }>
  busy: boolean
  onAgree: (agree: boolean) => void
}

function sceneFor(kind: Kind, tr: ReturnType<typeof useCopy>['tr']) {
  switch (kind) {
    case 'couple':
      return {
        event: tr('За ужином разговор о выходных стих.', 'At dinner, talk of weekend plans trails off.'),
        reading: tr(
          'Молчание легко принять за отказ от встречи.',
          'Silence might sound like a no to spending time together.',
        ),
        response: tr('Тогда один из вас может отменить планы за двоих.', 'One of you might cancel for both.'),
        step: tr('Оставьте вечер открытым, пока оба не решите.', 'Keep the evening open until you both decide.'),
        pause: tr('Мне нужна пауза. Про выходные скажу позже.', 'I need a break. I’ll come back to the weekend plans.'),
        resume: tr('Я всё ещё хочу провести вечер вместе. А ты?', 'I’d still like an evening together. Would you?'),
      }
    case 'friends':
      return {
        event: tr('Приглашение на прогулку осталось без ответа.', 'An invitation to go for a walk goes unanswered.'),
        reading: tr('Можно решить, что приглашение затерялось.', 'It might seem like the invitation got lost.'),
        response: tr(
          'Ещё одно сообщение может прозвучать как требование.',
          'A second message could feel like pressure.',
        ),
        step: tr(
          'Можно прогуляться без компании и отложить общие планы.',
          'Take a walk on your own and leave shared plans open.',
        ),
        pause: tr(
          'Хочу побыть в тишине. Если захочу пройтись, напишу.',
          'I need some quiet. I’ll text if I feel like a walk.',
        ),
        resume: tr('Мне удобно гулять вечером. Что тебе подходит?', 'Evenings work for me. What works for you?'),
      }
    case 'work':
      return {
        event: tr('Обсуждение правки в документе прервалось.', 'A discussion about an edit stops mid-thread.'),
        reading: tr('Тишина может показаться одобрением.', 'Silence might look like approval.'),
        response: tr('Так в работу может уйти непроверенная версия.', 'An unchecked draft could go into production.'),
        step: tr(
          'Оставьте правку в черновике до явного решения.',
          'Keep the edit in draft until there’s an explicit decision.',
        ),
        pause: tr(
          'Мне нужна пауза. Вернусь к правке в документе.',
          'I need a break. I’ll return to the edit in the document.',
        ),
        resume: tr(
          'Правка пока в черновике. Сверим этот абзац?',
          'The edit is still a draft. Shall we check this paragraph?',
        ),
      }
    case 'family':
      return {
        event: tr('Разговор о семейном празднике оборвался.', 'A conversation about a family gathering breaks off.'),
        reading: tr('Можно подумать, что всем подходит суббота.', 'It may seem that Saturday suits everyone.'),
        response: tr(
          'Кто-то может пообещать родным, что вы оба придёте.',
          'One of you might promise the family you’ll both be there.',
        ),
        step: tr('Подтвердите только собственные планы.', 'Confirm only your own plans.'),
        pause: tr(
          'Мне нужно время. О празднике я скажу за себя.',
          'I need time. I’ll speak for myself about the gathering.',
        ),
        resume: tr(
          'Я могу приехать в субботу. Тебе какой день удобнее?',
          'I can come on Saturday. Which day works for you?',
        ),
      }
    case 'home':
      return {
        event: tr('Вы прервали разговор об уборке.', 'You pause a conversation about cleaning.'),
        reading: tr(
          'Можно решить, что прежний график всех устраивает.',
          'It may seem the old schedule still works for everyone.',
        ),
        response: tr('В списке дел у другого окажется лишняя задача.', 'Someone could end up with an extra chore.'),
        step: tr('Запишите только то, что берёте на себя.', 'Write down only the chores you’ll take on.'),
        pause: tr(
          'Нужна пауза. Я дам знать, когда смогу вернуться к списку.',
          'I need a break. I’ll let you know when I can revisit the list.',
        ),
        resume: tr(
          'Я беру кухню. Остальное пока оставим открытым?',
          'I can take the kitchen. Can we leave the rest open?',
        ),
      }
  }
}

export function AuthorPerspectives({ shared, host, name, kind, busy, onAgree }: Props) {
  const { tr } = useCopy()
  const { outgoing, publication, plan } = shared
  if (!outgoing && !publication) { return null }
  const people = [
    { side: 'mine', label: tr('Вы', 'You'), color: host ? 'hz-self' : 'hz-peer', text: outgoing },
    { side: 'theirs', label: name, color: host ? 'hz-peer' : 'hz-self', text: publication },
  ]
  // При смене зрителя роли в примере остаются у тех же людей. Содержание строк не анализируем.
  if (!outgoing || (publication && !host)) { people.reverse() }
  const scene = sceneFor(kind, tr)
  const mine = !!plan?.mine
  const theirs = !!plan?.theirs
  const status = mine && theirs
    ? tr('Вы оба согласились.', 'You both agreed.')
    : mine
    ? tr('Только вы приняли предложение.', 'Only you have accepted.')
    : theirs
    ? tr(`Пока предложение поддерживает только ${name}.`, `Only ${name} has accepted.`)
    : tr('Пока это только предложение.', 'This is only a proposal.')
  return (
    <div data-instruction-shared="" className="pair-stack">
      <h2 className="hz-chapter">{tr('Инструкция к нам', 'Our guide')}</h2>
      {people.map(({ side, color, label, text }) =>
        text && (
          <div key={side} data-author={side} className={`hz-voice ${color}`}>
            <strong className={`hz-series ${color}`}>{label}</strong>
            <blockquote style={{ whiteSpace: 'pre-wrap' }}>
              {text.lines.map((line, i) => <p key={i} className="hz-quote" dir="auto">{line}</p>)}
            </blockquote>
            <details className="hz-note">
              <summary>{tr('Источник', 'Source')}</summary>
              {tr('Личная инструкция · версия', 'Personal guide · version')} {text.id.slice(0, 6)}
            </details>
          </div>
        )
      )}
      <p className="hz-copy">
        {tr('В первую очередь опирайтесь на слова выше. ', 'Let the words above guide you first. ')}
        {outgoing && publication
          ? tr(
            'Если просьбы расходятся, дайте место тишине. Тот, кто хочет поговорить, может записать свои мысли для себя.',
            'If the requests differ, leave room for quiet. Whoever wants to talk can jot down their thoughts privately.',
          )
          : outgoing
          ? tr(
            'Вы можете уточнить свою просьбу, когда захотите. Собеседник может учесть её и выбрать свой шаг.',
            'You can clarify your request whenever you want. The other person can take it into account and choose their own next step.',
          )
          : tr(
            'Сверьте свой следующий шаг с просьбой выше. Если он ей мешает, отложите его.',
            'Check your next step against the request above. If it gets in the way, put it on hold.',
          )}
      </p>
      <div data-scene="" className="pair-reason">
        <h3>{tr('Возможная ситуация', 'One possible situation')}</h3>
        <p className="hz-copy">
          {scene.event} {scene.reading} {scene.response} <strong>{scene.step}</strong>
        </p>
      </div>
      <section id="words" data-horizon="chapter" className="hz-panel pair-stack" tabIndex={-1}>
        <h3 className="hz-title">{tr('Что можно сказать', 'What you could say')}</h3>
        <p className="hz-note">
          {tr(
            'Ролями можно поменяться. Если кто-то уже попросил тишины, отложите обе реплики до его сигнала.',
            'You can switch roles. If someone has already asked for quiet, save both lines until they signal.',
          )}
        </p>
        {people.map(({ side, label, color }, index) => (
          <div key={side} className="pair-step">
            <strong className={`hz-series ${color}`}>{label}</strong>
            <p className="hz-copy">
              {index === 0
                ? tr(
                  'Прямая просьба помогает вовремя остановиться. Если срок давит, попросите паузу без точной даты.',
                  'A clear request makes it easier to stop. If a deadline adds pressure, ask for a break without setting a date.',
                )
                : tr(
                  'Терпение даёт время на выбор. Напоминания могут давить. Если просят тишины, сразу остановитесь. Эта фраза пригодится после сигнала, когда оба готовы.',
                  'Patience leaves room for choice. Reminders can add pressure. If they ask for quiet, stop right away. Try this line after their signal, when you both feel ready.',
                )}
            </p>
            <p className="hz-quote">{index === 0 ? scene.pause : scene.resume}</p>
          </div>
        ))}
        <div data-plan="pause-v1" className="pair-stack pair-later">
          <h4 className="hz-title">{tr('Как взять паузу', 'Taking a pause')}</h4>
          <p id="pause-proposal" className="hz-copy">
            {tr(
              'По просьбе любого из нас сразу прекращаем разговор и переписку. Кто попросил паузу, первым выходит на связь, если захочет. Продолжаем, только если оба хотим.',
              'If either of us asks for a pause, we stop talking and messaging right away. Whoever asked for the pause reaches out first if they wish. We continue only if we both want to.',
            )}
          </p>
          <p className="hz-note" id="pause-scope">
            {tr(
              'Вы соглашаетесь только с этим правилом паузы. Собеседник увидит согласие в той же теме.',
              'Your consent covers only this pause proposal for the selected topic. The other person can see it under the same topic.',
            )}
          </p>
          <p role="status" className={mine && theirs ? 'hz-success' : 'hz-note'}>{status}</p>
          <button
            type="button"
            className={mine ? 'hz-chip' : 'hz-button'}
            disabled={busy}
            aria-busy={busy}
            aria-describedby="pause-proposal pause-scope"
            onClick={() => onAgree(!mine)}
          >
            {busy
              ? tr('Сохраняем…', 'Saving…')
              : mine
              ? tr('Отозвать согласие', 'Withdraw consent')
              : tr('Принять предложение', 'Accept proposal')}
          </button>
        </div>
      </section>
    </div>
  )
}
