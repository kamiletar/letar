import type { Copy, Theme } from './interaction-scenes'
import type { Insight } from './interactions'
import { useCopy } from './ui'

// Пример допускает две трактовки. Не назначаем их конкретным людям по баллам.
const situations: Record<Theme, { opening: Copy; check: Copy }> = {
  space: {
    opening: [
      '«Представим, что во время сосредоточенной работы пришёл вопрос о сроке. Одному важно спланировать день, другому трудно вернуться к задаче. Как это было у вас?»',
      '“Imagine being asked about timing during focused work. One person may need to plan their day, the other may struggle to pick up the task again. What was it like for each of you?”',
    ],
    check: [
      'После следующего рабочего дня сверьте, хватило ли обновлений и удалось ли сохранить время без отвлечений.',
      'After the next workday, check whether updates were enough and focus time stayed clear.',
    ],
  },
  feedback: {
    opening: [
      '«Один и тот же комментарий можно прочесть как идею или как обязательную правку. Давайте посмотрим на конкретную фразу. Как каждый её понял?»',
      '“The same comment can sound like an idea or a required edit. Let’s look at the wording. How did each of you read it?”',
    ],
    check: [
      'После следующей проверки черновика сравните, какие правки каждый считал обязательными.',
      'After the next review, compare which edits each person thought were required.',
    ],
  },
  decision: {
    opening: [
      '«Иногда один уходит со встречи с принятым решением, а другой считает, что обсуждение ещё идёт. С чем ушёл каждый из вас?»',
      '“One person might leave a meeting with a decision while the other thinks the discussion is still open. What did each of you take away?”',
    ],
    check: [
      'В конце следующей встречи сравните, какое решение услышал каждый и что ещё открыто.',
      'At the end of the next meeting, compare what each person thinks was decided and what is still open.',
    ],
  },
  contact: {
    opening: [
      '«Пауза в переписке может дать время разобраться, а у коллеги в это время остановится работа. Что происходило по каждую сторону переписки?»',
      '“A pause in a chat can give one person time to think while someone else is blocked. What was happening on each side?”',
    ],
    check: [
      'В следующий раз проверьте, было ли обоим понятно, кто и когда выйдет на связь.',
      'Next time, check whether both people knew who would follow up and when.',
    ],
  },
  trust: {
    opening: [
      '«После передачи задачи один мог ожидать самостоятельного решения, другой — согласования. Как каждый понял границы своей ответственности?»',
      '“After a handoff, one person may expect independent action while the other expects a check-in. Where did each of you see your responsibility ending?”',
    ],
    check: [
      'После следующей передачи задачи сверьте, где потребовалось согласование и было ли это ожидаемо.',
      'After the next handoff, check which steps needed approval and whether both people expected that.',
    ],
  },
  pace: {
    opening: [
      '«Для одного показать результат может значить прислать набросок, для другого — законченную работу. Что каждый ожидал увидеть к назначенному сроку?»',
      '“Sharing progress might mean sending a sketch to one person and finished work to another. What did each of you expect by the agreed time?”',
    ],
    check: [
      'На следующей сдаче сравните ожидания с результатом. Назовите по одному признаку готовности.',
      'At the next delivery, compare expectations with the result. Each person can name one sign that the work is ready.',
    ],
  },
}

function mediationScene({ left, right, theme }: Insight): typeof situations[Theme] {
  const codes = [left.code, right.code]
  if (codes.includes('PAR') && codes.includes('SZD')) {
    return {
      opening: [
        '«Иногда пауза помогает собраться с мыслями. А в это время коллега гадает, вернутся ли к разговору. Как эти минуты прошли для каждого из вас?»',
        '“A pause can give someone time to think while a colleague wonders if the conversation will resume. What was that time like for each of you?”',
      ],
      check: [
        'Если оба хотят продолжить, договоритесь, кто и когда напишет первым. В этот срок достаточно сообщить, что нужно ещё время. Если кто-то попросил не писать, оставьте инициативу ему.',
        'If both people want to continue, agree who will reach out and when. A brief update that you need more time is enough. If someone asks for no messages, let them make the next move.',
      ],
    }
  }
  if (codes.includes('INA') && (codes.includes('OBC') || codes.includes('KAN'))) {
    return {
      opening: [
        '«Напоминание может помочь удержать срок или прервать работу в самый сложный момент. Что происходило у каждого, когда пришло сообщение?»',
        '“A reminder can keep work on schedule or interrupt the hardest part of the task. What was happening on each side when the message arrived?”',
      ],
      check: [
        'Предложите одну точку сверки и согласуйте повод для срочного сообщения. После задачи проверьте, хватило ли информации и времени без отвлечений.',
        'Try one check-in and agree on what warrants an urgent message. Afterwards, check whether both people had enough information and uninterrupted time.',
      ],
    }
  }
  if (theme === 'feedback' && codes.includes('NAR')) {
    return {
      opening: [
        '«Рассказ об общем результате одному может показаться полным, а другой не услышит в нём о своей части работы. Какой вклад каждый хотел бы сделать видимым?»',
        '“One person might find the project recap complete while the other feels their work was left out. Which contribution would each of you like to highlight?”',
      ],
      check: [
        'Перед следующей презентацией предложите каждому назвать вклад другого. Сверьте формулировки до встречи.',
        'Before the next presentation, invite each person to describe the other’s contribution and compare notes.',
      ],
    }
  }
  return situations[theme]
}

export function MediationGuide({ insight }: { insight: Insight }) {
  const { tr, lang } = useCopy()
  const i = lang === 'ru' ? 0 : 1
  const scene = mediationScene(insight)
  return (
    <details className="team-mediation">
      <summary className="hz-link">
        {tr('Как провести разговор с посредником', 'How to facilitate a conversation')}
      </summary>
      <p className="hz-note">
        {tr(
          'Пример для встречи с корпоративным психологом или ведущим. Обсудите его, если оба готовы. Показывать чужие профили не нужно.',
          'An example for a meeting with a workplace psychologist or facilitator. Use it if both people are willing. Keep other people’s profiles private.',
        )}
      </p>
      <h4>{tr('Как начать', 'One way to start')}</h4>
      <p className="hz-copy">{scene.opening[i]}</p>
      <h4>{tr('Дайте слово обоим', 'Give both people a turn')}</h4>
      <p className="hz-copy">
        {tr(
          'Предложите каждому описать один эпизод. Пусть второй перескажет услышанное и даст себя поправить. Можно взять паузу или ответить письменно.',
          'Invite each person to describe one incident. Ask the listener to reflect it back and allow corrections. Either person can pause or respond in writing.',
        )}
      </p>
      <h4>{tr('Что проверить вместе', 'What to check together')}</h4>
      <p className="hz-copy">{scene.check[i]}</p>
    </details>
  )
}
