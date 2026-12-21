import type { Locale } from '@/i18n/routing'
import { useState } from 'react'
import type { ProfileInsight } from '../_lib/profile-insights'

interface Conversation {
  reading: string
  check: string
  phrase: string
  give: string
  need: string
  message: string
  topic: string
}

const conversations: Record<Locale, Record<ProfileInsight['id'], Conversation>> = {
  ru: {
    solitude: {
      reading: 'Отказ от звонка легко принять за потерю интереса. А может, сегодня просто слишком шумно для разговора.',
      check: 'Тебе удобнее переписываться или лучше оставить разговор на потом?',
      phrase: 'Я хочу немного побыть один. Если захочется пообщаться, я сам напишу и спрошу, удобно ли тебе.',
      need:
        'Мне важно делиться увлечениями без насмешек. Особенно приятно, когда человек сам возвращается к моей идее спустя пару дней.',
      give:
        'Я могу порадоваться твоей находке, даже если мало знаю о теме. Если она увлечёт и меня, можем сделать что-нибудь вместе.',
      message: 'Люблю, когда у каждого есть своё дело и мы делимся находками, если обоим хочется.',
      topic: 'Как дать друг другу время наедине и показать, что мы снова хотим побыть вместе?',
    },
    pause: {
      reading:
        'Спокойное согласие может означать, что всё решено. А может, человек устал и ему трудно продолжать разговор.',
      check: 'Тебя устраивает такой вариант или лучше пока остановиться?',
      phrase:
        'Пока не получается объяснить, что я чувствую. Я напишу завтра вечером, даже если ещё не разберусь. Ты можешь отказаться от разговора.',
      need:
        'Мне важно, чтобы просьбу о паузе услышали сразу. Когда нам обоим тяжело, хочется знать, что к разговору вернёмся.',
      give: 'Я тоже могу остановиться по первой просьбе. Если мы договорились о времени, я сам выйду на связь.',
      message: 'Мне важно, чтобы мы оба могли попросить о передышке без объяснений.',
      topic: 'Если кому-то нужна пауза, как договоримся, кто и когда вернётся к разговору?',
    },
    choice: {
      reading:
        'Подробный план может прозвучать как окончательное решение. А иногда список просто помогает ничего не забыть.',
      check: 'Мы ещё выбираем? Можно предложить другой вариант?',
      phrase: 'У меня есть любимый вариант, но я хочу услышать твой. Можно отказаться от обоих.',
      need:
        'Мне важно, чтобы у нас обоих было право отказаться от общего плана, даже если кто-то уже потратил на него время.',
      give: 'Я могу заранее сказать, что для меня важно, и выслушать другой вариант без уговоров.',
      message: 'Мне нравится строить планы вместе и оставлять друг другу свободу передумать.',
      topic: 'Как мы будем выбирать, если один всё продумал, а второму хочется другого?',
    },
  },
  en: {
    solitude: {
      reading: 'Turning down a call can sound like losing interest. It might simply be too noisy to talk today.',
      check: 'Would you prefer to text or leave this for another time?',
      phrase:
        'I’d like some time alone. When I feel like talking, I’ll reach out and check if it’s a good time for you.',
      need:
        'I want to talk about my interests without being mocked. I love it when someone comes back to an idea of mine a few days later.',
      give:
        'I can be happy about your discovery even if I know little about it. If it catches my interest too, we could make something together.',
      message: 'I like having our own interests and sharing discoveries when we both feel like it.',
      topic: 'How can we give each other time alone and signal when we want company again?',
    },
    pause: {
      reading: 'A quiet yes could mean the matter is settled. Someone might also simply be too tired to keep talking.',
      check: 'Does that work for you, or would you prefer to stop here for now?',
      phrase:
        'I can’t put what I feel into words yet. I’ll check in tomorrow evening even if I’m still unsure. You can say no to talking.',
      need:
        'I want a request for a pause to be heard right away. When we’re both struggling, it helps to know we’ll check in again.',
      give: 'I can stop the first time you ask. If we agree on a time, I’ll reach out then.',
      message: 'I’d like us both to be able to ask for a break without having to explain.',
      topic: 'When one of us needs a pause, how will we decide who will check in and when?',
    },
    choice: {
      reading:
        'A detailed plan might sound like a final decision. Sometimes a list just helps someone remember everything.',
      check: 'Are we still deciding? Can I suggest another option?',
      phrase: 'I have a favourite option, and I’d like to hear yours. We can turn both down.',
      need: 'I want both of us to be free to turn down a plan even if one of us has already spent time on it.',
      give: 'I can say up front what matters to me and listen to an alternative without pushing my own idea.',
      message: 'I like making plans together while leaving each other room to change our minds.',
      topic: 'How would we decide if one of us has a plan and the other wants something else?',
    },
  },
}

export function insightConversation(lang: Locale, id: ProfileInsight['id']) {
  return conversations[lang][id]
}

export function PartnerExample({ lang, id }: { lang: Locale; id: ProfileInsight['id'] }) {
  const [preview, setPreview] = useState(false)
  const ru = lang === 'ru'
  const scene = conversations[lang][id]
  return (
    <details
      className="insight-extra"
      onToggle={(event) => {
        if (!event.currentTarget.open) { setPreview(false) }
      }}
    >
      <summary>{ru ? 'Кого я ищу?' : 'Who am I looking for?'}</summary>
      <p className="hz-note">
        {ru
          ? 'Личный пример по этой теме. Какие условия вам подходят, решаете вы.'
          : 'A private example for this topic. Only you can decide what matters to you.'}
      </p>
      <div className="guide-balance">
        <div>
          <strong>{ru ? 'Чего я хочу' : 'What I want'}</strong>
          <p>{scene.need}</p>
        </div>
        <div>
          <strong>{ru ? 'Что я могу дать' : 'What I can offer'}</strong>
          <p>{scene.give}</p>
        </div>
      </div>
      <button className="hz-link" type="button" aria-expanded={preview} onClick={() => setPreview(!preview)}>
        {preview ? (ru ? 'Скрыть пример' : 'Hide preview') : (ru ? 'Посмотреть пример сообщения' : 'Preview a message')}
      </button>
      {preview && (
        <div role="status">
          <p className="hz-note">
            {ru ? 'Видите только вы. Ничего не отправлено.' : 'Only you can see this. Nothing has been sent.'}
          </p>
          <p>{scene.message} {scene.topic}</p>
        </div>
      )}
    </details>
  )
}
