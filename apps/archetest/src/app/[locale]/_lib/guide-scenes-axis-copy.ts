import type { PersonalityTypeCode } from '../_data/personality-types'

type AxisCopy = { observation: string; action: string }

// При малом числе ответов предлагаем пример для самопроверки, не приписывая привычку.
export const TENTATIVE_COPY: Record<'ru' | 'en', Record<PersonalityTypeCode, string>> = {
  ru: {
    SZD: 'Я могу присмотреться, приятно ли мне иногда оставить вечер свободным от разговоров.',
    ASD: 'Я могу проверить на ближайшей встрече, станет ли мне легче, если порядок разговора известен заранее.',
    INA: 'Я могу понаблюдать, в какой момент разговора мне пригодилась бы короткая запись.',
    HYI: 'Я могу проверить, помогает ли мне короткая пауза, когда хочется действовать сразу.',
    HIS: 'Я могу прислушаться, хочется ли мне отклика, когда я рассказываю о чём-то интересном.',
    SZT: 'Я могу посмотреть, легче ли меня понять, если я покажу, как связал две идеи.',
    AVD: 'Я могу присмотреться, легче ли мне отвечать, когда собеседник приводит конкретный пример.',
    ALX: 'Я могу посмотреть, находятся ли слова для моего чувства сразу или мне нужно время.',
    BOR: 'Я могу прислушаться, удаётся ли мне обдумать решение, пока чувство ещё сильное.',
    PAR: 'Я могу проверить, прояснит ли мой вопрос смысл предложения.',
    OBC: 'Я могу заметить, в какой момент мне уже достаточно проверок.',
    PAG: 'Я могу попробовать выразить одно сомнение словами и посмотреть, каково мне это сделать.',
    DIR: 'Я могу прислушаться, удобно ли мне говорить о несогласии прямо.',
    HUM: 'Я могу проверить, совпала ли моя идея помощи с тем, чего человек хотел сам.',
    KAN: 'Я могу обратить внимание, легко ли человеку отказаться от моего предложения.',
    FAI: 'Я могу посмотреть, что помогает мне начать доверять человеку в небольшом общем деле.',
    MAC: 'Я могу заметить, знают ли другие, чего я сам надеюсь добиться своим предложением.',
    NAR: 'Я могу прислушаться, чего именно жду от отклика на свою работу.',
    ANT: 'Я могу проверить, чьи интересы затронет риск, на который я собираюсь пойти.',
    HON: 'Я могу посмотреть, одинаково ли мы понимаем, как разделить результат.',
    SAD: 'Я могу обратить внимание, приятно ли нам обоим то, что я считаю шуткой.',
    MAS: 'Я могу проверить до обещания, какую часть чужой просьбы в силах выполнить.',
    DEP: 'Я могу прислушаться, нужен ли мне совет или просто возможность проговорить свой выбор.',
    AAX: 'Я могу вспомнить, когда именно в выбранной связи за эти шесть месяцев мне хотелось ясности о нашем контакте.',
    AAV: 'Я могу вспомнить, когда именно в выбранной связи за эти шесть месяцев мне хотелось больше пространства.',
    BAR: 'Я могу оглянуться на тот период и заметить, менялись ли доступные мне силы.',
    DPR: 'Я могу сравнить, сколько сил уходило на привычное дело тогда и сколько нужно сегодня.',
  },
  en: {
    SZD: 'I can notice whether I sometimes enjoy leaving an evening free of conversation.',
    ASD: 'At my next meeting I can see whether knowing the plan in advance makes it easier for me.',
    INA: 'I can notice at what point in a conversation a quick note would help me.',
    HYI: 'I can see whether a short pause helps when I want to act straight away.',
    HIS: 'I can notice whether I’m hoping for a response when I share something interesting.',
    SZT: 'I can see whether I’m easier to follow when I show how I connected two ideas.',
    AVD: 'I can see whether I find it easier to respond when someone gives a specific example.',
    ALX: 'I can notice whether words for a feeling come straight away or take time.',
    BOR: 'I can see how easy it is to think through a decision while a feeling is still intense.',
    PAR: 'I can see whether asking a question helps me understand an offer.',
    OBC: 'I can notice when I’ve done enough checking.',
    PAG: 'I can try putting one doubt into words and see how that feels.',
    DIR: 'I can notice how comfortable I am expressing disagreement directly.',
    HUM: 'I can check whether the help I had in mind matches what the person actually wants.',
    KAN: 'I can notice how easy it is for someone to turn down my offer.',
    FAI: 'I can see what helps me begin trusting someone on a small project together.',
    MAC: 'I can notice whether others know what I hope to gain from my proposal.',
    NAR: 'I can notice what kind of response I’m hoping for when I share my work.',
    ANT: 'I can check who might be affected by a risk I’m about to take.',
    HON: 'I can see whether we have the same understanding of how to share the result.',
    SAD: 'I can check whether we’re both enjoying what I meant as a joke.',
    MAS: 'Before promising, I can check how much of a request I can actually take on.',
    DEP: 'I can notice whether I want advice or just a chance to talk through my choice.',
    AAX:
      'I can think about when I wanted clarity about staying in touch during those six months in the relationship I chose.',
    AAV: 'I can think about when I wanted more space during those six months in the relationship I chose.',
    BAR: 'I can look back at that period and see whether the energy I had available varied.',
    DPR: 'I can compare how much effort an ordinary task took then and how much it takes today.',
  },
}

export const AXIS_COPY: Record<'ru' | 'en', Record<PersonalityTypeCode, AxisCopy>> = {
  ru: {
    SZD: {
      observation: 'Мне может быть хорошо в тишине, даже когда рядом люди, с которыми приятно говорить.',
      action: 'Если захочу компании, могу сам предложить встретиться и спросить, удобно ли тебе.',
    },
    ASD: {
      observation: 'Мне может быть легче включиться в разговор, когда я заранее знаю, что нас ждёт.',
      action: 'Перед встречей я могу уточнить тему и попросить предупредить меня, если планы поменяются.',
    },
    INA: {
      observation: 'Когда мы перескакиваем с темы на тему, мне бывает трудно удержать нить.',
      action: 'В конце разговора я могу коротко записать, о чём мы договорились, и свериться с тобой.',
    },
    HYI: {
      observation: 'Когда хочется что-то сделать сразу, ожидание может стоить мне усилий.',
      action: 'Если мысль кажется срочной, я могу сохранить её в заметке и проверить позже, стоит ли её озвучить.',
    },
    HIS: {
      observation: 'Мне может быть важен живой отклик на то, чем я делюсь.',
      action: 'Когда мне захочется поделиться находкой, я могу сначала спросить, есть ли у тебя на это время.',
    },
    SZT: {
      observation: 'Я могу увидеть связь там, где другому человеку пока видны две отдельные вещи.',
      action: 'Я могу начать с одного примера и показать, как пришёл к своей идее.',
    },
    AVD: {
      observation: 'Мне может быть трудно откликнуться, если я жду резкой оценки.',
      action: 'Я могу попросить разобрать один конкретный момент и отдельно сказать, с чем я согласен.',
    },
    ALX: {
      observation: 'У меня может ещё не быть слов для того, что со мной происходит.',
      action: 'Пока не нахожу слов для чувства, я могу назвать то, что произошло, и попросить время подумать.',
    },
    BOR: {
      observation: 'Сильный отклик может на время занять всё моё внимание.',
      action: 'Если эмоции захлестнут, я могу отложить решение и предложить вернуться к нему, когда мы оба готовы.',
    },
    PAR: {
      observation: 'Мне может хотеться перепроверить смысл предложения до того, как на него соглашусь.',
      action: 'Я могу пересказать, как понял предложение, и дать тебе поправить меня.',
    },
    OBC: {
      observation: 'Точность в деталях может много для меня значить.',
      action: 'Я могу заранее спросить, какая проверка будет достаточной, и на ней остановиться.',
    },
    PAG: {
      observation: 'Мне может быть легче показать сомнение косвенно, чем сразу возразить.',
      action: 'Если у меня есть оговорка, я могу назвать один пункт и предложить к нему поправку.',
    },
    DIR: {
      observation: 'Мне может нравиться, когда о разногласиях говорят прямо.',
      action: 'Я могу назвать, с чем именно не согласен, и дать тебе время ответить в удобной форме.',
    },
    HUM: {
      observation: 'Мне может быть важно замечать человека за делом, которое он выполняет.',
      action: 'Прежде чем подключаться, я могу спросить, какая помощь тебе пригодится.',
    },
    KAN: {
      observation: 'Мне может быть важно, чтобы у другого оставалось собственное решение.',
      action: 'Я могу оставить предложение открытым и дать тебе возможность отказаться без объяснений.',
    },
    FAI: {
      observation: 'Мне может быть легко встретить новое предложение с доверием.',
      action: 'Я могу начать с небольшого общего дела и договориться, как мы сообщим друг другу о переменах.',
    },
    MAC: {
      observation: 'Я могу уделять много внимания тому, как мои доводы повлияют на решение.',
      action: 'Я могу прямо сказать, какого результата сам хочу и что получу от него.',
    },
    NAR: {
      observation: 'Мне может быть важно, чтобы мой вклад заметили.',
      action: 'Я могу отдельно назвать свою работу и то, что получилось благодаря тебе.',
    },
    ANT: {
      observation: 'Я могу быть готов попробовать шаг с неопределённым исходом.',
      action: 'До пробы я могу обозначить, чем рискую сам, и спросить, какую часть риска ты готов принять.',
    },
    HON: {
      observation: 'Мне может быть важно, кому достаются выгода и заслуги общего дела.',
      action: 'Я могу предложить распределить расходы и результат заранее и выслушать твою поправку.',
    },
    SAD: {
      observation: 'То, что кажется мне безобидной шуткой, может оказаться неприятным для другого.',
      action: 'Если шутка задела, я могу сразу остановиться и спросить, нужно ли что-то исправить.',
    },
    MAS: {
      observation: 'Я могу согласиться взять на себя больше, чем мне удобно.',
      action: 'Перед согласием я могу назвать ту часть, на которую у меня сейчас хватает сил.',
    },
    DEP: {
      observation: 'Мне может быть легче сделать выбор, когда есть с кем его обсудить.',
      action: 'Я могу попросить совета, дать тебе возможность отказаться и принять решение сам.',
    },
    AAX: {
      observation: 'В той близкой связи, о которой я отвечал, меня могла тревожить неопределённость.',
      action: 'В этой связи я могу попросить об одном понятном знаке, что мы остаёмся в контакте.',
    },
    AAV: {
      observation: 'В той близкой связи, о которой я отвечал, дистанция могла быть для меня важной.',
      action: 'В этой связи я могу назвать, сколько личного пространства мне нужно сегодня.',
    },
    BAR: {
      observation: 'В период, о котором я отвечал, мой запас энергии мог меняться.',
      action: 'Я могу свериться с силами, которые есть сегодня, прежде чем что-то пообещать.',
    },
    DPR: {
      observation: 'В тот период у меня могло быть меньше сил на привычные дела.',
      action: 'Сегодня я могу выбрать одно посильное дело и оставить себе право остальное отложить.',
    },
  },
  en: {
    SZD: {
      observation: 'I may enjoy some quiet even around people I like talking to.',
      action: 'If I want company, I can suggest meeting up and ask if it works for you.',
    },
    ASD: {
      observation: 'I may find it easier to join a conversation when I know what to expect.',
      action: 'Before we meet, I can check what we’ll cover and ask for a heads-up if plans change.',
    },
    INA: {
      observation: 'When we jump between topics, I may find it hard to keep track.',
      action: 'At the end I can jot down what we agreed and check it with you.',
    },
    HYI: {
      observation: 'When I want to act straight away, waiting may take effort.',
      action: 'If a thought feels urgent, I can make a note and decide later whether to bring it up.',
    },
    HIS: {
      observation: 'It may matter to me to hear a response when I share something.',
      action: 'When I want to share a discovery, I can first ask if you have time for it.',
    },
    SZT: {
      observation: 'I may see a connection where someone else still sees two separate things.',
      action: 'I can start with one example and show you how I got to my idea.',
    },
    AVD: {
      observation: 'I may find it hard to respond when I expect harsh criticism.',
      action: 'I can ask to talk about one specific moment and say which part I agree with.',
    },
    ALX: {
      observation: 'I might not have words yet for what I’m feeling.',
      action: 'While I look for words, I can describe what happened and ask for time to think.',
    },
    BOR: {
      observation: 'A strong reaction can take up all my attention for a while.',
      action: 'If I feel overwhelmed, I can put the decision on hold and suggest coming back when we’re both ready.',
    },
    PAR: {
      observation: 'I may want to double-check what an offer means before agreeing.',
      action: 'I can put the offer in my own words and give you a chance to correct me.',
    },
    OBC: {
      observation: 'Getting the details right may matter a great deal to me.',
      action: 'I can ask what would count as a sufficient check and stop there.',
    },
    PAG: {
      observation: 'It may feel easier to hint at a doubt than to object straight away.',
      action: 'If I have a concern, I can name one point and suggest a change.',
    },
    DIR: {
      observation: 'I may appreciate hearing disagreements expressed directly.',
      action: 'I can say exactly what I disagree with and give you time to answer in a way that suits you.',
    },
    HUM: {
      observation: 'It may matter to me to see the person behind the work they do.',
      action: 'Before stepping in, I can ask what kind of help would be welcome.',
    },
    KAN: {
      observation: 'It may matter to me that the other person gets to make their own decision.',
      action: 'I can leave the offer open and give you room to decline without explaining.',
    },
    FAI: {
      observation: 'I may find it easy to give a new proposal the benefit of the doubt.',
      action: 'I can start with something small and agree how we’ll let each other know if plans change.',
    },
    MAC: {
      observation: 'I may give a lot of thought to how my arguments will shape a decision.',
      action: 'I can say openly what outcome I want and what I stand to gain.',
    },
    NAR: {
      observation: 'Having my contribution noticed may matter to me.',
      action: 'I can name the work I did and give credit for what you made possible.',
    },
    ANT: {
      observation: 'I may be willing to try something whose outcome is uncertain.',
      action: 'Before a trial I can spell out my own risk and ask how much of it you’re willing to share.',
    },
    HON: {
      observation: 'How we share the benefits and credit for our work may matter to me.',
      action: 'I can suggest how we’ll split the costs and benefits in advance and hear your changes.',
    },
    SAD: {
      observation: 'Something I find funny may feel unpleasant to someone else.',
      action: 'If a joke hurts, I can stop straight away and ask whether there’s something I can put right.',
    },
    MAS: {
      observation: 'I may agree to take on more than I feel comfortable with.',
      action: 'Before saying yes, I can name the part I actually have energy for.',
    },
    DEP: {
      observation: 'Having someone to talk things through with may help me make a choice.',
      action: 'I can ask for advice, give you room to decline and make the decision myself.',
    },
    AAX: {
      observation: 'In the close relationship I answered about, uncertainty may have worried me.',
      action: 'In this relationship I can ask for one clear sign that we’re still in touch.',
    },
    AAV: {
      observation: 'In the close relationship I answered about, some distance may have mattered to me.',
      action: 'In this relationship I can say how much space I need today.',
    },
    BAR: {
      observation: 'During the period I answered about, my energy may have varied.',
      action: 'Before promising anything, I can check how much energy I have today.',
    },
    DPR: {
      observation: 'During that period I may have had less energy for familiar activities.',
      action: 'Today I can pick one manageable task and give myself permission to postpone the rest.',
    },
  },
}
