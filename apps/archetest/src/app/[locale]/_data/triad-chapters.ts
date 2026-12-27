import type { Chapter, Pair, Trio } from './experience-chapters'

// Разные варианты одной истории позволяют сравнить действия, не ранжируя людей.
export const triadChapters: Record<'light' | 'dark', Chapter<Pair> | Chapter<Trio>> = {
  light: {
    book: {
      title: 'Adam Grant. Give and Take',
      url: 'https://www.penguinrandomhouse.com/books/312425/give-and-take-by-adam-grant/9780143124986/',
    },
    bookRu: {
      title: 'Адам Грант. «Брать или отдавать?»',
      url: 'https://www.mann-ivanov-ferber.ru/catalog/product/give-and-take/',
    },
    ru: {
      intro:
        'В светлой триаде три разных вопроса. Замечаю ли я ценность другого человека? Оставляю ли ему право решать? Готов ли я поначалу верить в его добрые намерения? Можно уважать человека, сомневаться в его обещании и всё же дать ему шанс.',
      limit:
        'Это три стороны общения. Здесь нет оценки доброты. Низкий балл не означает жестокости, высокий не обязывает вас жертвовать собой. Светлая и тёмная триады могут проявляться у одного человека.',
      parts: [
        [
          'Гуманизм · HUM',
          'Стажёр ошибся в расчёте. Можно указать на ошибку и заметить, что он первым обнаружил проблему. Признание его вклада не отменяет необходимости всё проверить.',
          'Получится ли обсудить один поступок без вывода о человеке целиком?',
        ],
        [
          'Кантианство · KAN',
          'Друг умеет чинить технику. Прежде чем пообещать его помощь соседу, можно узнать, хочет ли он вообще этим заниматься. Даже заслуженная похвала порой мешает отказаться.',
          'Сможет ли человек сказать мне «нет» без оправданий и потери расположения?',
        ],
        [
          'Вера в людей · FAI',
          'Близкий второй раз опаздывает. Можно выслушать его объяснение и договориться, сколько вы готовы ждать. Доверие допускает пересмотр, особенно если обещания снова расходятся с делом.',
          'Какой небольшой шаг даст нам обоим возможность проверить договорённость?',
        ],
      ],
      title: 'Кто выйдет в субботу?',
      example:
        'В команде нужен человек на выходной. Маша знает, что Саша обычно выручает, и едва не вписывает его в график. Вместо этого она уточняет условия оплаты и спрашивает Сашу наедине. У него уже есть планы.',
      heard: [
        'Ты слишком всем доверяешь.',
        'Тебе что, трудно ещё раз помочь?',
      ],
      support:
        'Заботиться о людях и беречь своё время вполне совместимо. Если доверие однажды подвели, вам может понадобиться больше подтверждений. Вы вправе сами решать, как быстро сближаться, сколько отдавать и когда остановиться.',
      facets: [
        'Я замечаю, чей вклад в общее дело пропустили.',
        'Мне легче помогать, когда у просьбы есть понятный конец.',
        'Я устаю, когда моё согласие заранее считают решённым делом.',
        'Спрашиваю, нужна ли помощь, прежде чем брать дело на себя.',
        'Скажи, пожалуйста, какой именно помощи ты ждёшь.',
        'Мне важно, чтобы мы оба могли отказаться и остаться близкими.',
      ],
      scenes: [
        'В споре я злюсь на коллегу, но замечаю хорошую идею в его предложении. Говорю об этом и возвращаюсь к тому, с чем не согласен.',
        'Планирую поездку за двоих. Перед оплатой показываю второй вариант и оставляю время подумать. Оказывается, другу нужен совсем другой отдых.',
        'Знакомый возвращает долг позже срока. Я готов выслушать его, но следующую сумму пока не даю.',
      ],
      views: [
        [
          'Тобой легко воспользоваться.',
          'Я хочу дать человеку шанс и заранее решить, чем готов рискнуть.',
        ],
        [
          'Если тебе не всё равно, ты согласишься.',
          'Мне важно, что с тобой. Сегодня могу поговорить полчаса, а приехать не смогу.',
        ],
      ],
      accept:
        'Доверие, уважение к выбору и внимание к чужому вкладу могут поддерживать отношения. У ваших сил и времени тоже есть цена.',
      watch:
        'Если согласие стало способом избежать обиды, после помощи копится злость или вам страшно отказать, стоит присмотреться к условиям просьбы. Угрозы и принуждение требуют внимания к вашей безопасности.',
      step:
        'Перед следующим «да» уточните объём, срок и возможность отказаться. Если просите сами, назовите запасной вариант и примите отказ без уговоров. Сравните со второй версией истории про субботу.',
      quotes: [
        'Я хочу помочь. Могу сделать одну часть сегодня, остальное нужно распределить.',
        'Мне сложно сразу понять, хватит ли сил. Дай мне время до вечера, пожалуйста.',
      ],
      note:
        'Сравните помощь по собственному выбору и помощь, на которую рассчитывают без спроса. Типы обмена у Гранта и шкалы этой главы описывают разные вещи.',
      reasons: [
        'Первая публикация о трёх составляющих и их связи с тёмной триадой. В Архетесте другой набор вопросов.',
        'Четыре исследования о различии между заботой и пренебрежением собой. По баллу гуманизма нельзя определить, где проходит ваша граница.',
      ],
    },
    en: {
      intro:
        'The light triad asks three different questions. Do I see another person’s worth? Do I leave the decision to them? Do I tend to assume good intentions at first? You can respect someone, doubt a promise and still offer a chance.',
      limit:
        'These are three aspects of interaction. There is no kindness grade. A low score doesn’t imply cruelty, and a high score doesn’t oblige you to sacrifice yourself. Both triads can show up in one person.',
      parts: [
        [
          'Humanism · HUM',
          'A trainee made a calculation error. You can point it out and notice that they caught the problem first. Giving credit still leaves room to check the figures.',
          'Can I discuss one action without judging the whole person?',
        ],
        [
          'Kantianism · KAN',
          'A friend fixes electronics. Before promising their help to a neighbour, ask if they want to take it on. Even well-earned praise can make it difficult to decline.',
          'Can someone say no to me without making excuses or losing my regard?',
        ],
        [
          'Faith in humanity · FAI',
          'A friend is late for the second time. You can hear them out and agree how long you’re willing to wait. Trust can change as you get more evidence.',
          'What small step would let us both see if the agreement works?',
        ],
      ],
      title: 'Who can cover Saturday?',
      example:
        'The team needs weekend cover. Mia knows Alex often helps out and almost puts him on the rota. Instead she checks the pay and asks him privately. He already has plans.',
      heard: [
        'You trust everyone too easily.',
        'Surely you can help one more time?',
      ],
      support:
        'Caring about people can go together with protecting your time. If someone has let you down, you may need more evidence. You can decide how fast to get close, how much to give and when to stop.',
      facets: [
        'I notice whose contribution has been overlooked.',
        'Helping feels easier when I know where the request ends.',
        'I get tired when people take my agreement for granted.',
        'I ask whether help is wanted before taking over.',
        'Please tell me exactly what kind of help you’re looking for.',
        'It matters to me that we can both say no and stay close.',
      ],
      scenes: [
        'I’m angry with a colleague but notice a good idea in their proposal. I acknowledge it and return to our disagreement.',
        'I’m planning a trip for two. Before paying I show my friend a second option and give them time. They want a different kind of break.',
        'Someone pays me back late. I’m ready to hear them out but I’m holding off on another loan.',
      ],
      views: [
        [
          'People can take advantage of you.',
          'I want to offer a chance and decide up front what I’m willing to risk.',
        ],
        [
          'If you cared, you’d say yes.',
          'I care about what’s going on. I can talk for half an hour today but I can’t come over.',
        ],
      ],
      accept:
        'Trust, respect for choice and noticing contributions can support a relationship. Your energy and time also matter.',
      watch:
        'If you agree to avoid upsetting others, feel resentful afterwards or fear saying no, take a closer look at the terms of the request. Threats and coercion call for attention to your safety.',
      step:
        'Before saying yes, check the scope, deadline and whether you can decline. When asking, name a backup option and take no for an answer. Compare the other version of Saturday’s story.',
      quotes: [
        'I want to help. I can take one part today. We’ll need to share the rest.',
        'I need time to work out if I have the energy. Could you give me until this evening?',
      ],
      note:
        'Look for the difference between choosing to help and being taken for granted. Grant’s styles of giving and the scales here describe different things.',
      reasons: [
        'The original study of the three components and their relationship to the dark triad. Archetest uses different questions.',
        'Four studies distinguishing care from self-neglect. A humanism score cannot tell where your boundary lies.',
      ],
    },
    links: [
      [
        'Kaufman et al. · 2019',
        'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.00467/full',
      ],
      [
        'Distinctions of unmitigated communion from communion',
        'https://pubmed.ncbi.nlm.nih.gov/9686454/',
      ],
    ],
  },
  dark: {
    book: {
      title: 'Douglas Stone, Bruce Patton, Sheila Heen. Difficult Conversations',
      url:
        'https://www.penguinrandomhouse.com/books/331191/difficult-conversations-by-douglas-stone-bruce-patton-and-sheila-heen/',
    },
    ru: {
      intro:
        'В тёмной триаде исследователи рассматривают расчёт при влиянии на других, стремление к признанию и готовность идти на риск, пренебрегая последствиями для людей. В обычной жизни полезно заметить момент, когда настойчивость превращается в давление. По баллам нельзя узнать намерения человека.',
      limit:
        'NAR и ANT уже встречались в характере. PSY на схеме — другое обозначение ANT. Одни и те же ответы показаны дважды. Отдельного подтверждения, диагноза или прогноза опасности здесь нет.',
      parts: [
        [
          'Макиавеллизм · MAC',
          'Вы знаете, кто поддержит идею на встрече. Заранее обсудить сомнения с коллегами может быть полезно. Скрыть от них важное условие, чтобы легче получить согласие, значит лишить их части выбора.',
          'Останется ли предложение привлекательным, если назвать и мою выгоду, и чужие затраты?',
        ],
        [
          'Нарциссизм · NAR',
          'После удачного запуска хочется, чтобы заметили вашу работу. Защищать свой вклад можно по-разному. Одно дело — назвать, что вы сделали. Другое — умолчать о людях, без которых ничего бы не вышло.',
          'Могу ли я попросить признания, сохранив за другими их авторство?',
        ],
        [
          'Психопатия в модели триады · PSY / ANT',
          'В споре о сроках легко сказать «рискнём». Но если исправлять последствия будет другой человек, его согласие особенно важно. В тесте ANT включает и ответы об отношении к правилам. Этих данных недостаточно, чтобы судить о способности к сочувствию.',
          'Кому достанется риск, если мой план не сработает? Может ли этот человек остановить решение?',
        ],
      ],
      title: 'Кто выйдет в субботу?',
      example:
        'На встрече Маша говорит, что Саша ведь всегда спасает команду. Все смотрят на него. Саша соглашается и потом отменяет свои планы. Маша хотела быстро закрыть смену и только позже поняла, как трудно было отказать при всех.',
      heard: [
        'Ты всегда добиваешься своего.',
        'Для тебя всё соревнование.',
      ],
      support:
        'Когда вас так описывают, бывает трудно расслышать за общей оценкой конкретную претензию. Вы вправе хотеть успеха, признания и влияния. Полезно уточнить, что именно произошло и что другой человек мог потерять. Даже если вы не хотели давить, можно признать последствия и вернуть ему выбор.',
      facets: [
        'Я быстро замечаю, чьё мнение повлияет на решение.',
        'Мне помогает прямо назвать, что я хочу получить.',
        'Я устаю, когда приходится всё время доказывать свой вклад.',
        'Перед общим решением проверяю, кто понесёт расходы.',
        'Скажи, если мой тон звучит так, будто решение уже принято.',
        'Я хочу слышать несогласие, даже когда тороплюсь.',
      ],
      scenes: [
        'У меня есть выгодный вариант. Замечаю, что собираюсь рассказать о неудобном условии только после согласия. Останавливаюсь и называю его сейчас.',
        'В презентации осталось моё имя, а имя коллеги исчезло. Мне приятно внимание, но я возвращаю подпись и рассказываю, кто что сделал.',
        'Мне хочется сразу запустить идею. Если ошибусь, переделывать всё будет ночная смена. Прошу команду определить, при каких условиях мы остановимся.',
      ],
      views: [
        [
          'Ты всё решил за нас.',
          'Я заметил, что тороплю с ответом. Давайте вернёмся к вариантам, включая отказ.',
        ],
        [
          'Ты не признаёшь ошибок.',
          'Мне трудно слышать критику. Я хочу понять, что могу исправить сейчас.',
        ],
      ],
      accept:
        'Заявлять о своих интересах и просить признания допустимо. Другой человек вправе получить полную информацию и свободно отказаться. Уважение к себе совместимо с признанием причинённого вреда.',
      watch:
        'Обман, угрозы, унижение и игнорирование отказа могут причинять вред при любом балле. Если вы давите, остановитесь, уберите последствия отказа и предложите способ исправить ущерб. Если давление направлено на вас, прежде всего позаботьтесь о безопасности и поддержке.',
      step:
        'В истории про субботу Маша может сама снять Сашу с дежурства и найти замену. Если у вас есть похожая договорённость, спросите наедине, свободно ли человек согласился. Подготовьте вариант, в котором его отказ не обернётся наказанием.',
      quotes: [
        'Я хочу, чтобы мой вклад заметили. Давай укажем, что сделал каждый из нас.',
        'Я поспешил и поставил тебя перед фактом. Ты можешь отказаться. Я сам займусь поиском другого решения.',
      ],
      note:
        'На английском. Посмотрите, как авторы предлагают обсуждать разницу между намерением и тем, как поступок повлиял на другого человека.',
      reasons: [
        'Исходная работа о трёх пересекающихся чертах в неклинической выборке.',
        'Метаанализ об ограничениях коротких самоотчётов и пересечении измерений.',
        'Исследование различий между стремлением к восхищению и соперничеством. Балл NAR их не разделяет.',
      ],
    },
    en: {
      intro:
        'The dark triad looks at strategic influence, a drive for recognition and taking risks with little regard for the cost to others. In everyday life it can help to notice when persistence turns into pressure. Scores cannot reveal a person’s intentions.',
      limit:
        'NAR and ANT also appear under character. PSY on the diagram is another label for ANT. These are the same answers shown twice. They offer no independent confirmation, diagnosis or prediction of danger.',
      parts: [
        [
          'Machiavellianism · MAC',
          'You know whose support will matter at a meeting. Discussing doubts in advance can help. Hiding a key condition to make agreement easier limits the other person’s choice.',
          'Would the offer still appeal if I named both my gain and their costs?',
        ],
        [
          'Narcissism · NAR',
          'After a successful launch you want your work noticed. You could describe what you contributed. Or you might leave out the people who made the launch possible.',
          'Can I ask for recognition while giving others credit for their work?',
        ],
        [
          'Psychopathy in the triad model · PSY / ANT',
          'It’s easy to say “let’s risk it” in a debate about deadlines. If someone else has to fix the consequences, their agreement matters. ANT includes attitudes towards rules. It cannot tell us how much empathy someone has.',
          'Who carries the risk if my plan fails? Can they stop the decision?',
        ],
      ],
      title: 'Who can cover Saturday?',
      example:
        'At the meeting Mia says Alex always saves the team. Everyone looks at him. Alex agrees, then cancels his plans. Mia wanted to fill a shift quickly. Only later does she realise how hard it was to say no in front of everyone.',
      heard: [
        'You always get your way.',
        'Everything’s a competition to you.',
      ],
      support:
        'When people describe you like this, it can be hard to hear a specific concern. Wanting success, recognition and influence is understandable. It helps to ask what happened and what it cost the other person. Even if you never meant to push, you can acknowledge the impact and restore their choice.',
      facets: [
        'I quickly notice whose opinion will influence the decision.',
        'It helps me to say openly what I hope to gain.',
        'I get tired of constantly having to prove my contribution.',
        'Before a shared decision I check who will bear the costs.',
        'Tell me if I sound as though the decision has already been made.',
        'I want to hear disagreement even when I’m in a hurry.',
      ],
      scenes: [
        'I have a proposal that benefits me. I notice I’m about to save an inconvenient condition until after we agree. I stop and name it now.',
        'My name is still on the slides and a colleague’s is missing. I enjoy the attention, but I put the credit back and explain who did what.',
        'I want to launch an idea immediately. If it fails the night shift will have to redo everything. I ask the team to set conditions for stopping.',
      ],
      views: [
        [
          'You’ve decided for us.',
          'I’ve been rushing the answer. Let’s revisit the options, including saying no.',
        ],
        [
          'You never admit mistakes.',
          'Criticism is hard for me to hear. I want to understand what I can put right now.',
        ],
      ],
      accept:
        'You can speak up for your interests and ask for recognition. Other people deserve the full picture and the freedom to decline. Self-respect can coexist with acknowledging harm.',
      watch:
        'Deception, threats, humiliation and ignoring a refusal can cause harm at any score. If you are applying pressure, stop, remove penalties for saying no and offer repair. If someone pressures you, prioritise safety and support.',
      step:
        'In Saturday’s story Mia could take Alex off the rota and find cover herself. For a similar agreement, check privately whether the other person felt free to choose. Have a plan that won’t penalise them for declining.',
      quotes: [
        'I want my work to be recognised. Can we list what each of us contributed?',
        'I moved too fast and made it sound final. You can decline. I’ll take responsibility for finding another solution.',
      ],
      note:
        'Look for the distinction between what you intended and the impact of your actions. The book focuses on conversation skills.',
      reasons: [
        'The original study of three overlapping traits in a nonclinical sample.',
        'A meta-analysis on overlapping measures and the limits of brief self-reports.',
        'Research on admiration and rivalry. The NAR score cannot separate these pathways.',
      ],
    },
    links: [
      [
        'Paulhus & Williams · 2002',
        'https://www2.psych.ubc.ca/~dpaulhus/research/DARK_TRAITS/ARTICLES/JRP%20Paulhus%20%26%20Williams.2002.pdf',
      ],
      [
        'Muris et al. · 2017',
        'https://pubmed.ncbi.nlm.nih.gov/28346115/',
      ],
      [
        'Back et al. · 2013',
        'https://pubmed.ncbi.nlm.nih.gov/24128186/',
      ],
    ],
  },
}
