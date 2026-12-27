import type { Theme } from '../_lib/experience-topics'
import type { PersonalityTypeCode } from './personality-types'

type SceneLines = Record<'ru' | 'en', [string, string, string]>
// Короткие версии следуют порядку трёх сцен. Их можно изменить до добавления в карточку.
export const shortScenes: Partial<Record<PersonalityTypeCode | Theme, SceneLines>> = {
  SZD: {
    ru: [
      'Я могу скучать по тебе и хотеть провести вечер один.',
      'Иногда мои лучшие мысли приходят уже после встречи. Я пришлю их позже.',
      'Я рядом. Мне нужно немного времени, чтобы подобрать слова.',
    ],
    en: [
      'I can miss you and still want an evening alone.',
      'My best ideas sometimes come after a meeting. I’ll send them later.',
      'I’m here. I need time to find the words.',
    ],
  },
  PAR: {
    ru: [
      'Когда все замолкают, я начинаю гадать, что произошло. Помоги мне понять.',
      'Давай уточним, кто увидит мой черновик.',
      'Мне важно знать, что наш разговор останется между нами.',
    ],
    en: [
      'When everyone falls silent I start guessing. Help me understand.',
      'Let’s check who will see my draft.',
      'I need our conversation to stay private.',
    ],
  },
  SZT: {
    ru: [
      'Иногда запах или образ помогает мне найти решение.',
      'Я люблю делиться неожиданными совпадениями.',
      'Сначала мне проще объяснить впечатление через образ.',
    ],
    en: [
      'Sometimes a smell or an image helps me solve a problem.',
      'I enjoy sharing unexpected coincidences.',
      'It helps to start with an image when I describe an experience.',
    ],
  },
  ANT: {
    ru: [
      'Я люблю искать короткий путь. Проверим вместе, безопасен ли он?',
      'Хочу предложить более простой способ и сверить результат.',
      'Мне проще договориться о времени, если я понимаю причину.',
    ],
    en: [
      'I like shortcuts. Can we check this one is safe?',
      'I’d like to try a simpler way and check the result.',
      'Knowing why a time matters helps me agree on it.',
    ],
  },
  BOR: {
    ru: [
      'Мне обидно, что встреча сорвалась. Давай выберем другой день.',
      'Знакомое лицо в зале очень меня поддерживает.',
      'Мне трудно понять короткий ответ. Ты сейчас занят?',
    ],
    en: [
      'I’m upset we had to cancel. Could we pick another day?',
      'A familiar face in the audience helps me.',
      'Short answers leave me unsure. Are you busy?',
    ],
  },
  HIS: {
    ru: [
      'Мне нравится рассказывать истории и видеть твою реакцию.',
      'Когда я говорю, мне помогает даже небольшой знак, что меня слышат.',
      'Я могу шутить, даже когда мне грустно прощаться.',
    ],
    en: [
      'I like telling stories and seeing your reaction.',
      'Even a small sign that you’re listening helps me.',
      'I can joke when I’m sad to say goodbye.',
    ],
  },
  NAR: {
    ru: [
      'Мне важно, чтобы в общем результате заметили и мой вклад.',
      'Мне нужно время, чтобы спокойно обдумать замечание.',
      'Я радуюсь за тебя и тоже мечтаю о таком признании.',
    ],
    en: [
      'I’d like my contribution to be recognised too.',
      'I need time to think about feedback.',
      'I’m happy for you and hope for recognition too.',
    ],
  },
  AVD: {
    ru: [
      'Я хочу прийти. Подскажи, кто ещё будет?',
      'Мне легче вызваться, когда я понимаю, чего от меня ждут.',
      'Давай войдём вместе. Так мне проще знакомиться.',
    ],
    en: [
      'I’d like to come. Who else will be there?',
      'It’s easier to volunteer when I know what’s expected.',
      'Could we go in together? Meeting people feels easier that way.',
    ],
  },
  DEP: {
    ru: [
      'Сегодня мне хочется выбрать своё блюдо.',
      'Мне хочется поделиться выбором и услышать поддержку.',
      'Давай обсудим варианты. Решение я хочу принять сам.',
    ],
    en: [
      'I’d like to choose my own meal today.',
      'I’d love some encouragement about my choice.',
      'Let’s talk through the options. I’d like to decide myself.',
    ],
  },
  OBC: {
    ru: [
      'Мне спокойнее, когда всё важное для поездки лежит в одном месте.',
      'Давай заранее решим, какие детали действительно важны.',
      'Я хочу оставить время на музыку, даже если остались дела.',
    ],
    en: [
      'I feel calmer with travel essentials in one place.',
      'Let’s agree on which details matter.',
      'I want to keep time for music even with chores left.',
    ],
  },
  focus: {
    ru: [
      'Помоги вспомнить, за чем я шёл.',
      'Я запишу мысль, чтобы дослушать тебя.',
      'Мне бывает легче слушать, когда руки чем-то заняты.',
    ],
    en: [
      'Can you remind me what I went to get?',
      'I’ll note my idea so I can keep listening.',
      'Keeping my hands busy can help me listen.',
    ],
  },
  senses: {
    ru: [
      'Давай отойдём от шума. Мне трудно разобрать слова.',
      'Подскажи, к которому часу прийти?',
      'После долгого общения мне нужна тишина.',
    ],
    en: [
      'Could we move away from the noise? I’m missing words.',
      'What time should I arrive?',
      'After a day of talking I need quiet.',
    ],
  },
  rhythm: {
    ru: [
      'Мне нравится новое, когда привычные вещи на своих местах.',
      'Если я теряю нить в шуме, повтори последнюю мысль.',
      'Когда я увлекаюсь, напомни мне про ужин.',
    ],
    en: [
      'I enjoy novelty when familiar things stay in place.',
      'If I lose the thread in noise, please repeat the last point.',
      'If I get absorbed, remind me about dinner.',
    ],
  },
  energy: {
    ru: [
      'Мой сон сильно изменился. Поможешь мне обсудить это со специалистом?',
      'Давай отложим покупку и проверим планы вместе.',
      'Мне поможет постепенное возвращение к делам.',
    ],
    en: [
      'My sleep has changed a lot. Can you help me talk to a professional?',
      'Let’s pause the purchase and check our plans together.',
      'It helps to ease back into things gradually.',
    ],
  },
  interest: {
    ru: [
      'Я вижу сообщение. Пока у меня мало сил на ответ.',
      'Сегодня мне нужна помощь с посудой.',
      'Спасибо, что гуляешь со мной без ожиданий.',
    ],
    en: [
      'I saw your message. I have little energy to reply today.',
      'Could you help with the dishes today?',
      'Thank you for walking with me without expectations.',
    ],
  },
  light: {
    ru: [
      'Я не согласен с частью предложения и хочу сохранить твою идею.',
      'Перед оплатой хочу узнать, какой вариант тебе подходит.',
      'Давай обсудим, что произошло и о чём договоримся на этот раз.',
    ],
    en: [
      'I disagree with part of the plan and want to keep your idea.',
      'Before paying I’d like to know which option suits you.',
      'Let’s discuss what happened and what to agree this time.',
    ],
  },
  dark: {
    ru: [
      'Расскажу, что я получаю от этого решения.',
      'Я хочу вернуть в презентацию имена всех авторов.',
      'Давай решим, кто исправит ошибку, прежде чем начинать.',
    ],
    en: [
      'I’ll explain what I gain from this decision.',
      'I want every contributor named in the slides.',
      'Before we start, let’s agree who would fix a mistake.',
    ],
  },
  feelings: {
    ru: [
      'Я иногда только дома понимаю, что почувствовал.',
      'Когда мне не хватает слов, я могу помочь делом.',
      'Вчерашний разговор меня задел. Я ещё разбираюсь почему.',
    ],
    en: [
      'Sometimes I only recognise feelings back home.',
      'I can help in practical ways when words fail.',
      'Yesterday’s talk hurt. I’m still working out why.',
    ],
  },
  closeness: {
    ru: [
      'Когда ты занят, мне помогает знать, когда мы созвонимся.',
      'Я хочу обнять тебя и поговорить позже наедине.',
      'Мне легче говорить на прогулке вдвоём.',
    ],
    en: [
      'When you’re busy it helps to know when we’ll talk.',
      'I’d like a hug and a private talk later.',
      'It’s easier to talk on a walk together.',
    ],
  },
  protest: {
    ru: [
      'Пожалуйста, спроси о моих планах до распределения дел.',
      'Я злюсь и откладываю ответ. Хочу обсудить причину.',
      'Я не смогу отвезти вещи. Давай решим, кого попросить.',
    ],
    en: [
      'Please ask about my plans before assigning tasks.',
      'I’m angry and delaying my reply. Let’s discuss why.',
      'I can’t drive the boxes over. Who else could we ask?',
    ],
  },
  candour: {
    ru: [
      'Можно поделиться одной идеей по поводу перехода?',
      'Ты хочешь отзыв или просто показать, что получилось?',
      'Мне хочется наедине уточнить причину решения.',
    ],
    en: [
      'Could I share an idea about the transition?',
      'Would you like feedback or just to show me?',
      'I’d like to discuss the decision in private.',
    ],
  },
  resonance: {
    ru: [
      'Я замечаю напряжение. Хочешь поговорить?',
      'Я всё ещё радуюсь твоей новости.',
      'Я могу молча пройтись рядом и помочь с вещами.',
    ],
    en: [
      'I sense tension. Want to talk?',
      'Your news still makes me smile.',
      'I can walk with you quietly and carry something.',
    ],
  },
  interests: {
    ru: [
      'Мне интересно разбираться в истории вещей.',
      'Мне приятно встретить человека с общим увлечением.',
      'Дай мне минуту зафиксировать, где я остановился.',
    ],
    en: [
      'I enjoy tracing the history of things.',
      'It’s lovely to meet someone who shares my interest.',
      'Give me a minute to mark where I stopped.',
    ],
  },
  fairness: {
    ru: [
      'Давайте учтём время на подготовку.',
      'Я хочу соблюдать общую очередь.',
      'Спасибо за отзыв. Коллега тоже помог с проверкой.',
    ],
    en: [
      'Let’s include preparation time.',
      'I’d like to wait my turn.',
      'Thanks for the feedback. A colleague helped check this too.',
    ],
  },
  limits: {
    ru: [
      'Я слышу, что пора остановиться. Сменим тему.',
      'Пожалуйста, не пересказывай эту историю на работе.',
      'Я удалил запись. Что ещё я могу исправить?',
    ],
    en: [
      'I hear you. Let’s change the subject.',
      'Please keep that story out of work.',
      'I removed the recording. What else can I repair?',
    ],
  },
  body: {
    ru: [
      'Я замечаю ошибки и хочу сделать перерыв.',
      'Мне нужна подмена на время обеда.',
      'Мне нужен привал. Давайте остановимся.',
    ],
    en: [
      'I’m making mistakes and need a break.',
      'I need someone to cover lunch.',
      'I need a rest. Let’s stop.',
    ],
  },
}
