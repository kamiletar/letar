import type { GuideTopic } from './guide-topics'

interface SceneCopy {
  title: string
  strength: string
  risk: string
  self: string
  close?: string
  work?: string
  reply: string
}

export const SCENE_COPY: Record<'ru' | 'en', Record<GuideTopic, SceneCopy>> = {
  ru: {
    quiet: {
      title: 'Когда я выбираю тишину',
      strength: 'Наедине с собой я могу прислушаться к тому, чего мне хочется.',
      risk: 'Мою просьбу о тишине легко принять за отказ от будущих встреч.',
      self: 'Я могу попросить оставить приглашение в силе, даже если сейчас пропущу встречу.',
      close: 'Если я попрошу побыть один, дай мне это время. Позвать меня в другой день по-прежнему можно.',
      work: 'Если я попрошу время на самостоятельную работу, оставь, пожалуйста, вопрос в сообщении.',
      reply: '«Хорошо. Если потом захочешь поговорить, спроси, свободен ли я».',
    },
    conversation: {
      title: 'Как мне легче участвовать в разговоре',
      strength: 'Если мы даём друг другу закончить мысль, я успеваю и выслушать тебя, и добавить что-то своё.',
      risk: 'Если мы оба спешим, я могу уйти с другим пониманием того, на чём мы остановились.',
      self: 'Я могу предложить свериться, какое продолжение разговора устроит нас обоих.',
      close: 'Спроси, удобно ли мне сейчас обсудить это. Я тоже могу подождать.',
      work: 'Если нужен ответ к определённому времени, скажи мне об этом в начале обсуждения.',
      reply: '«Я сейчас не успеваю. Давай выберем минуту, когда сможем дослушать друг друга».',
    },
    focus: {
      title: 'Когда мне хочется показать находку',
      strength: 'Если у нас есть время, я могу превратить находку в повод вместе что-то придумать.',
      risk: 'Моя готовность увлечённо рассказывать ещё ничего не говорит о том, есть ли у тебя силы слушать.',
      self: 'Я могу попросить немного внимания и услышать в ответ «позже».',
      close: 'Когда я захочу чем-то поделиться, скажи, есть ли у тебя настроение посмотреть вместе.',
      work: 'Пока я занят задачей, пришли вопрос сообщением. Когда закончу, можно выбрать время посмотреть результат.',
      reply: '«Я хочу увидеть, что у тебя получилось. Сейчас не успеваю, покажешь позже?»',
    },
    pause: {
      title: 'Если я беру паузу после трудного разговора',
      strength: 'Пауза может дать мне время выбрать слова и услышать твою сторону.',
      risk: 'Если я снова напишу про что-то обычное, это ещё не означает, что я готов продолжить спор.',
      self: '«Давай пока остановимся. Я напишу вечером, даже если всё ещё буду искать слова».',
      close:
        'Если я попрошу тишины, дай мне её. Когда договоримся вернуться к разговору, мне может помочь мягкое «Я рядом. Можем начать, когда тебе будет удобно».',
      work:
        'Если мне нужна пауза в обсуждении, оставь один вопрос письменно. К решению можно вернуться по взаимной договорённости.',
      reply: '«Рад тебя слышать. К прошлому разговору вернёмся, когда будем готовы оба».',
    },
    decision: {
      title: 'Прежде чем я соглашусь',
      strength: 'Мне легче отвечать за договорённость, которую мы оба поняли одинаково.',
      risk: 'Если мы пропустим проверку смысла, моё согласие может относиться совсем к другой детали.',
      self: 'Я могу попросить проверить один конкретный пункт вместе.',
      close: 'Если мы по-разному поняли наш план, давай сравним, чего каждый от него ждёт.',
      work: 'Пришли мне формулировку решения, чтобы я мог подтвердить свою часть.',
      reply: '«С этой частью я согласен. Остальное хочу обдумать отдельно».',
    },
    trust: {
      title: 'Как я предлагаю что-то делать вместе',
      strength: 'Я могу дать нам обоим возможность проверить договорённость на одном небольшом деле.',
      risk: 'Если я приму вежливый ответ за согласие, у тебя может не остаться удобного способа возразить.',
      self: 'Я могу спросить, подходит ли моё предложение, и принять другой ответ.',
      close: 'Скажи, чего бы тебе самому хотелось от этой затеи. Можно и вовсе её отложить.',
      work: 'До начала общего дела обозначь свои условия. Если план не подходит, обсудим другой вариант.',
      reply: '«Я пока не готов соглашаться на весь план. Вот что я готов попробовать».',
    },
    contribution: {
      title: 'Как я вхожу в общее дело',
      strength: 'Я могу сделать свой вклад понятным ещё до того, как мы начнём.',
      risk: 'Если я сам выберу условия для двоих, последствия моего выбора могут достаться и тебе.',
      self: 'Я могу попросить сверить условия, пока ещё легко изменить план.',
      close: 'Давай решим, что каждый готов вложить в наш замысел и когда можно передумать.',
      work: 'Сверь со мной роли и условия до старта. Если какая-то часть не подходит, её можно перераспределить.',
      reply: '«За это я готов отвечать. За остальное пока не возьмусь».',
    },
    boundaries: {
      title: 'Где я могу остановиться',
      strength: 'Если я вовремя замечу границу, у нас остаётся возможность изменить договорённость.',
      risk: 'По моему молчанию или улыбке легко ошибиться в том, что мне подходит. Я тоже могу так ошибиться.',
      self: 'Я могу попросить оставить место для прямого «стоп» с обеих сторон.',
      close: 'Если что-то перестанет тебе подходить, скажи. Я тоже могу взять паузу или изменить ответ.',
      work: 'Если нагрузка или тон обсуждения перестали тебе подходить, скажи мне прямо или напиши отдельно.',
      reply: '«Я хочу на этом остановиться. К остальному могу вернуться позже».',
    },
    relationship: {
      title: 'Одна связь, о которой я отвечал',
      strength: 'Я могу посмотреть, что помогает мне и этому человеку сохранять контакт.',
      risk:
        'Мои ответы относятся к одной выбранной безопасной связи за шесть месяцев. В другой связи у меня может быть иначе.',
      self: 'Я могу спросить именно этого человека, какой способ общаться подходит нам сейчас.',
      reply: '«Я бы предложил другой способ. Давай посмотрим, устроит ли он нас обоих».',
    },
    period: {
      title: 'Личная заметка о том периоде',
      strength: 'Я могу учитывать своё состояние, когда выбираю нагрузку на сегодня.',
      risk: 'Мои ответы относятся к тому периоду. Сегодня у меня может быть другое самочувствие.',
      self: 'Если мне нужна помощь сейчас, я могу попросить о конкретной вещи и дать человеку возможность отказаться.',
      reply: '«Сегодня я не смогу взять это целиком. Могу помочь с одной частью».',
    },
  },
  en: {
    quiet: {
      title: 'When I choose quiet',
      strength: 'Time alone can give me space to notice what I want.',
      risk: 'My request for quiet can sound like I’m turning down future invitations too.',
      self: 'I can ask for the invitation to stay open even if I sit this one out.',
      close: 'If I ask for time on my own, please give me that time. You can still invite me another day.',
      work: 'If I ask for time to work independently, please leave your question in a message.',
      reply: '“Okay. If you’d like to talk later, ask me if I’m free.”',
    },
    conversation: {
      title: 'What helps me join a conversation',
      strength: 'When we give each other time to finish, I can hear you out and add an idea of my own.',
      risk: 'If we’re both in a hurry, I may leave with a different understanding of where we landed.',
      self: 'I can suggest checking how we’d both like to continue the conversation.',
      close: 'Ask if now works for me to talk about this. I can wait too.',
      work: 'If you need an answer by a particular time, let me know when we start.',
      reply: '“I can’t give this enough time right now. Let’s pick a moment when we can hear each other out.”',
    },
    focus: {
      title: 'When I want to share a discovery',
      strength: 'If we have time, I can turn a discovery into a chance to think something up together.',
      risk: 'My eagerness to tell you about it says little about whether you have the energy to listen.',
      self: 'I can ask for a moment of attention and leave room to hear “later”.',
      close: 'When I want to share something, tell me whether you feel like looking at it together.',
      work:
        'While I’m focused on a task, please send your question in a message. When I finish, we can pick a time to look at the result.',
      reply: '“I’d like to see what you found. I’m tied up right now. Could you show me later?”',
    },
    pause: {
      title: 'If I need a pause after a difficult conversation',
      strength: 'A pause may give me time to choose my words and hear your side.',
      risk: 'If I message about something ordinary again, I may still need time before returning to the disagreement.',
      self: '“Can we pause here? I’ll check in this evening, even if I’m still looking for words.”',
      close:
        'If I ask for quiet, please give me space. When we check in again, it may help to hear “I’m here. We can start when you feel ready.”',
      work:
        'If I need a pause in a discussion, leave one question in writing. We can return to the decision when we both agree.',
      reply: '“Good to hear from you. We can come back to our earlier conversation when we’re both ready.”',
    },
    decision: {
      title: 'Before I say yes',
      strength: 'It’s easier for me to stand by an agreement when we both understand it the same way.',
      risk: 'If we skip checking what we mean, I might be agreeing to a different detail altogether.',
      self: 'I can ask to check one specific point together.',
      close: 'If we understood our plan differently, let’s compare what each of us expects.',
      work: 'Send me the decision in writing so I can confirm my part.',
      reply: '“I agree with this part. I’d like to think about the rest separately.”',
    },
    trust: {
      title: 'How I suggest doing something together',
      strength: 'I can give us both room to try an agreement out on something small.',
      risk: 'If I take a polite response as agreement, it may become awkward for you to object.',
      self: 'I can ask whether my offer works and accept a different answer.',
      close: 'Tell me what you’d like from this idea. We can put it aside altogether.',
      work:
        'Before we start, let me know your conditions. If the plan doesn’t work for you, we can discuss another option.',
      reply: '“I’m not ready to agree to the whole plan yet. Here’s what I am willing to try.”',
    },
    contribution: {
      title: 'What I bring to a joint effort',
      strength: 'I can make my contribution clear before we begin.',
      risk: 'If I set the terms for both of us, you may end up carrying consequences of my choice.',
      self: 'I can ask to check the terms while the plan is still easy to change.',
      close: 'Let’s decide what each of us wants to put into this idea and when we can change our minds.',
      work: 'Check the roles and terms with me before we start. If part of the work doesn’t fit, we can reassign it.',
      reply: '“I can take responsibility for this. I’m not ready to take on the rest.”',
    },
    boundaries: {
      title: 'Where I can call a stop',
      strength: 'If I notice a boundary in time, we still have room to change our agreement.',
      risk: 'A smile or silence can give you the wrong idea about what works for me. I can misread yours too.',
      self: 'I can ask to leave room for a clear “stop” from either of us.',
      close: 'Tell me if something stops working for you. I can take a pause or change my answer too.',
      work:
        'If the workload or tone of the discussion stops working for you, tell me directly or message me separately.',
      reply: '“I’d like to stop here. I can come back to the rest later.”',
    },
    relationship: {
      title: 'The one relationship I answered about',
      strength: 'I can look at what helps this person and me stay in touch.',
      risk:
        'My answers are about one safe relationship I chose and cover six months. I may feel differently in another relationship.',
      self: 'I can ask this particular person what kind of contact works for both of us now.',
      reply: '“I’d suggest another way. Let’s see if it works for both of us.”',
    },
    period: {
      title: 'A private note about that period',
      strength: 'I can take how I’m feeling into account when choosing today’s workload.',
      risk: 'My answers describe that period. I may feel differently today.',
      self: 'If I need help now, I can ask for one specific thing and give the person space to decline.',
      reply: '“I can’t take the whole thing on today. I can help with one part.”',
    },
  },
}
