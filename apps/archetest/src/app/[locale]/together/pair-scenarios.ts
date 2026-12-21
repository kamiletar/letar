import type { Rule } from './interaction-rules'
import type { Copy } from './interaction-scenes'
import type { Kind } from './model'

// Ситуации вымышленные. Профили дают основание предложить сцену, а действия остаются за участниками.
export const pairScenarios: Record<Kind, (Rule & { example: Copy })[]> = {
  work: [
    {
      axes: ['OBC', 'MAC'],
      theme: 'pace',
      title: ['Что входит в сдачу работы', 'What counts as delivery'],
      example: [
        'Представьте, что коллега предлагает показать заказчику черновой отчёт. Перед отправкой запишите вместе, какие сведения уже проверены и какие ещё могут измениться.',
        'Imagine a colleague suggests sharing a draft report with the client. Before sending it, note together which figures have been checked and which may still change.',
      ],
      plus: [
        'Внимание к деталям помогает выбрать обязательную проверку, а взгляд на интересы сторон подсказывает, какую часть можно показать раньше.',
        'Attention to detail can identify an essential check. Thinking about what each party needs can reveal what could be shared early.',
      ],
      risk: [
        'Если польза ранней отправки остаётся за кадром, просьба пропустить часть проверок может показаться снижением требований. И наоборот, проверку легко списать на придирчивость.',
        'When the reason for sending early is unclear, skipping checks may look like lowering standards. The remaining checks can also be dismissed as nitpicking.',
      ],
      first: [
        'Отделите обязательную проверку от доработок. «До отправки сверю итоговые цифры. Оформление можно поправить потом».',
        'Separate the essential check from refinements. “I’ll verify the totals before we send it. The formatting can wait.”',
      ],
      second: [
        'Объясните, кому поможет ранняя версия, и согласуйте, как её обозначить. «Заказчику нужен порядок расходов. Предлагаю отправить цифры с пометкой, что это черновик».',
        'Explain who benefits from an early version and agree on how to label it. “The client needs a rough idea of costs. Could we send the figures marked as a draft?”',
      ],
    },
    {
      axes: ['INA', 'KAN'],
      theme: 'decision',
      title: ['Напоминание по договорённости', 'A reminder you agreed on'],
      example: [
        'Допустим, подготовку макета прервала срочная задача. Сверьте ближайший шаг и решите, кто подаст сигнал, если работа снова прервётся.',
        'Imagine an urgent task interrupts work on a mockup. Agree on the next step and who will give a heads-up if work is interrupted again.',
      ],
      plus: [
        'Короткая отметка о следующем шаге помогает вернуться к макету. Уважение к рабочей самостоятельности помогает выбрать подсказку, которая действительно пригодится.',
        'A brief note about the next step makes it easier to return to the mockup. Respecting each other’s way of working helps you choose a reminder that will actually help.',
      ],
      risk: [
        'Один может потерять нить после переключения, а другой откладывать напоминание, чтобы не вмешиваться. Задержку тогда легко обнаружить слишком поздно.',
        'One person may lose their place after switching tasks while the other holds back to give them room. Both might discover the delay too late.',
      ],
      first: [
        'Оставьте возле задачи следующий шаг и запросите одно напоминание, если оно поможет. «Дальше мне нужно сверить размеры. Напомни, пожалуйста, если к обеду не будет статуса».',
        'Note the next step on the task and ask for one reminder if it would help. “Next I need to check the dimensions. Please nudge me if there’s no update by lunch.”',
      ],
      second: [
        'Скажите, зачем вам нужен результат, и проверьте, подходит ли договорённость. «Мне нужен макет для верстки. Тебе по-прежнему удобно одно напоминание в обед?»',
        'Say what depends on the work and check that the arrangement still suits them. “I need the mockup for layout. Is one reminder at lunch still helpful?”',
      ],
    },
  ],
  friends: [
    {
      axes: ['HIS', 'HUM'],
      theme: 'contact',
      title: ['Есть ли сейчас силы выслушать', 'Is now a good time to listen?'],
      example: [
        'Представьте, что одному из вас хочется поделиться новостью в конце утомительного дня. Вместе решите, хватит ли сейчас сил на разговор или лучше выбрать другой момент.',
        'Imagine one of you has news to share at the end of a tiring day. Decide together whether you have the energy to talk now or would prefer another time.',
      ],
      plus: [
        'Живой рассказ даёт повод разделить важный момент. Внимание к другому помогает заметить, какой отклик нужен.',
        'An animated story can make an important moment shared. Paying attention to your friend can help you notice what kind of response would matter to them.',
      ],
      risk: [
        'Тихий отклик можно принять за равнодушие и усилить напор. Друг может продолжить слушать из заботы, даже если ему уже нужен перерыв.',
        'A quiet response can look like indifference and lead to trying harder for a reaction. A caring friend might keep listening past the point when they need a break.',
      ],
      first: [
        'Скажите, какой отклик вам нужен, и дайте другу выбрать момент. «Хочу поделиться хорошей новостью. Есть минутка сейчас или лучше завтра?»',
        'Say what you want to share and let your friend choose the moment. “I have some good news. Do you have a minute now, or would tomorrow be better?”',
      ],
      second: [
        'Дайте тёплый отклик и честно назовите предел. «Хочу услышать. Сегодня сил на короткую версию, а детали с удовольствием послушаю завтра».',
        'Show interest and say how much time you have. “I want to hear it. I have energy for the short version now, and I’d love the full story tomorrow.”',
      ],
    },
    {
      axes: ['HON', 'MAC'],
      theme: 'decision',
      title: ['Сколько стоит общий план', 'What the plan costs each friend'],
      example: [
        'Допустим, на дружескую поездку есть пакет со скидкой, а часть услуг нужна только одному из вас. Сравните итог для каждого при покупке пакета и отдельных услуг.',
        'Suppose there’s a package deal for a trip with a friend and only one of you needs some extras. Compare what each of you would pay with the package and with separate bookings.',
      ],
      plus: [
        'Внимание к справедливой доле помогает сравнить расходы каждого. Умение видеть выгоду пакета помогает найти доступный вариант.',
        'A concern for fair shares helps compare what each person will pay. An eye for a good deal can uncover an affordable option.',
      ],
      risk: [
        'Общая скидка может скрыть, что один платит за ненужную услугу. Возражать сложнее после брони или при всей компании.',
        'A group discount can hide the fact that one person would pay for something they don’t need. It is harder to raise that concern after booking or in front of the group.',
      ],
      first: [
        'Сверьте доли наедине до брони. «Давай посчитаем, сколько платит каждый, если дополнительные услуги взять отдельно».',
        'Compare shares privately before booking. “Let’s see what we’d each pay if we bought the extras separately.”',
      ],
      second: [
        'Назовите свою выгоду и покажите альтернативу. «Мне нужен трансфер, поэтому пакет выгоден мне. Вот вариант без трансфера, посмотрим обе цены?»',
        'Name what you gain and show another option. “I need the transfer, so the package is a good deal for me. Here’s one without the transfer. Shall we compare prices?”',
      ],
    },
  ],
  family: [
    {
      axes: ['PAG', 'KAN'],
      theme: 'decision',
      title: ['Можно ли возразить семейному плану', 'Room to object to a family plan'],
      example: [
        'Допустим, вы выбираете, у кого пройдёт семейный праздник. Прежде чем сообщить всем решение, проверьте вдвоём, кто действительно может принять гостей в этот раз.',
        'Imagine you’re deciding who will host a family celebration. Before announcing a plan, check together who can actually host this time.',
      ],
      plus: [
        'Принцип очередности помогает распределять нагрузку. Готовность заметить, где привычный порядок перестал работать, помогает сохранить его справедливым.',
        'Taking turns helps share the work. Noticing when the usual arrangement stops working helps keep it fair.',
      ],
      risk: [
        'При ссылке на семейное правило прямое возражение может даваться труднее. Тишину легко принять за подтверждение и сообщить всем о решении раньше времени.',
        'It can be harder to object when a family rule is invoked. Silence may be taken as agreement and the plan announced too early.',
      ],
      first: [
        'Назовите одну конкретную границу до объявления. «У себя я в этот раз гостей не приму. Могу помочь с едой».',
        'State one concrete limit before the announcement. “I can’t host this time. I can help with food.”',
      ],
      second: [
        'Оставьте время возразить, прежде чем написать в семейный чат. «Мы обычно чередуемся. Если сейчас это неудобно, давай найдём другой вариант».',
        'Leave room for an objection before posting in the family chat. “We usually take turns. If that doesn’t work this time, let’s find another option.”',
      ],
    },
    {
      axes: ['ALX', 'HUM'],
      theme: 'feedback',
      title: ['Поддержка, когда трудно подобрать слова', 'Support when words are hard to find'],
      example: [
        'Представьте, что после трудного семейного разговора трудно подобрать слова. Попробуйте договориться об одном простом действии, например вместе пройтись в тишине.',
        'Imagine it’s hard to find words after a difficult family conversation. Agree on one simple thing to do, such as taking a quiet walk together.',
      ],
      plus: [
        'Тёплое присутствие может помочь, пока слова не нашлись. Простая просьба о том, что нужно сейчас, даёт родственнику понятный ориентир.',
        'A warm presence can help while words are still taking shape. A simple request can give a relative something concrete to respond to.',
      ],
      risk: [
        'Участливые вопросы могут стать ещё одной задачей. Если в ответ мало слов, легко предложить помощь, которая в этот момент не нужна.',
        'Well-meant questions can become another task. When few words are available, it’s easy to offer help that doesn’t fit the moment.',
      ],
      first: [
        'Начните с простой просьбы без объяснения чувств. «Я пока не знаю, как это описать. Можешь просто побыть рядом?»',
        'Start with a simple request, without having to explain how you feel. “I’m still finding the words. Could you just sit with me?”',
      ],
      second: [
        'Предложите конкретный выбор и дайте время ответить. «Могу побыть рядом или дать тебе тишину. Подойдёт любой ответ».',
        'Offer a simple choice and give them time to answer. “I can sit with you or give you some quiet. Either is fine.”',
      ],
    },
    {
      axes: ['HON', 'MAC'],
      theme: 'pace',
      title: ['Как разделить помощь родным', 'How to share care for a relative'],
      example: [
        'Допустим, вы распределяете помощь родственнику на неделю. Вдвоём запишите весь путь от списка продуктов до доставки, а потом распределите шаги.',
        'Suppose you’re sharing support for a relative this week. List what needs to happen from making the grocery list to getting the food delivered, then divide those steps.',
      ],
      plus: [
        'Справедливый учёт нагрузки делает видимой работу за кадром. Взгляд на ограничения каждого помогает найти выполнимый график.',
        'A fair account of the workload makes behind-the-scenes work visible. Looking at each person’s constraints helps find a schedule that will hold up.',
      ],
      risk: [
        'Две равные по счёту задачи могут требовать разных усилий. Удобный для одного обмен окажется накладным, если не проговорить дорогу и согласования.',
        'Two tasks can count the same and take very different effort. A swap that suits one person may burden the other if travel and coordination are left out.',
      ],
      first: [
        'Включите время на дорогу и звонки, когда сравниваете нагрузку. «Давай запишем и саму поездку, и кто согласует список».',
        'Count travel and calls when you compare workloads. “Let’s write down both who makes the trip and who checks the grocery list.”',
      ],
      second: [
        'Предложите обмен и назовите своё ограничение. «В будни мне далеко ехать. Могу согласовать список и оформить доставку. Тебе такой вариант удобен?»',
        'Propose a swap and explain your constraint. “It’s hard for me to make the trip on weekdays. I can check the list and arrange delivery. Would that work for you?”',
      ],
    },
  ],
  couple: [
    {
      axes: ['AVD', 'NAR'],
      theme: 'feedback',
      title: ['Когда просьба заслоняет вклад', 'When a request overshadows effort'],
      example: [
        'Представьте, что один из вас приготовил ужин, а второй задержался. Обсудите, что вам обоим понравилось в этой заботе и о чём в следующий раз стоит договориться заранее.',
        'Imagine one of you made dinner and the other ran late. Talk about what you each appreciated in the gesture and what you’d like to agree on in advance next time.',
      ],
      plus: [
        'Чуткость к тону помогает высказать просьбу бережно. Внимание к вкладу помогает сохранить благодарность даже при разногласии.',
        'Sensitivity to tone can make a request gentler. Paying attention to effort can keep appreciation in the conversation when you disagree.',
      ],
      risk: [
        'Просьбу о перемене легко услышать как обесценивание усилий. В ответ на защитную реакцию другому может стать ещё труднее договорить.',
        'A request for a change may sound like a dismissal of effort. A defensive reply could make it harder for the other person to finish their point.',
      ],
      first: [
        'Отметьте конкретное усилие и сформулируйте просьбу. «Спасибо за ужин. В следующий раз спишемся заранее, чтобы поужинать вместе?»',
        'Acknowledge what they did and make the request. “Thanks for dinner. Can we check in ahead of time next time so we can eat together?”',
      ],
      second: [
        'Уточните просьбу и отдельно скажите, что для вас важно. «Давай сверять планы заранее. Мне было важно приготовить для нас ужин».',
        'Reflect the request and name what mattered to you. “I hear you want us to check plans first. Making dinner for us mattered to me.”',
      ],
    },
    {
      axes: ['SZD', 'FAI'],
      theme: 'space',
      title: ['Пауза рядом с общим планом', 'Time alone within a shared plan'],
      example: [
        'Допустим, вы договорились провести вечер вместе. Если одному нужно побыть наедине, выберите одно общее дело на вечер и согласуйте, когда к нему вернётесь.',
        'Suppose you’ve planned an evening together. If one of you needs time alone, choose one thing to keep in the plan and agree on when you’ll do it.',
      ],
      plus: [
        'Время наедине помогает восстановить внимание. Доверие даёт возможность спокойно подвинуть планы, если оба понимают, какой договор остаётся в силе.',
        'Time alone can restore attention. Trust makes it easier to move the plan around when you’re both clear about what still stands.',
      ],
      risk: [
        'Один может считать паузу небольшой частью вечера. Другой полагается на прежнее обещание и продолжает ждать, пока время уже уходит.',
        'One person may see the break as a small part of the evening. The other may still be relying on the original plan as time slips by.',
      ],
      first: [
        'Скажите, сколько времени хотите побыть наедине и что предлагаете сохранить. «Хочу полчаса тишины. После этого поужинаем вместе, если тебе удобно?»',
        'Say how much solo time you want and which part of the plan you’d like to keep. “I’d like half an hour to myself. Would dinner together after that still work for you?”',
      ],
      second: [
        'Сверьте обновлённый план и скажите, какая часть вечера для вас важна. «Полчаса подходит. Я хочу, чтобы у нас осталось время спокойно поесть вместе».',
        'Confirm the new plan and say which part of the evening matters to you. “Half an hour works. I’d like us to have time for dinner together without rushing.”',
      ],
    },
  ],
  home: [
    {
      axes: ['OBC', 'ANT'],
      theme: 'pace',
      title: ['Проба перед общей покупкой', 'A trial before a shared purchase'],
      example: [
        'Допустим, вы нашли шкаф со скидкой для общей комнаты. Прежде чем платить, разметьте его размеры на полу и вместе проверьте, свободно ли открывается дверь.',
        'Suppose you find a wardrobe on sale for a shared room. Before paying, mark its footprint on the floor and check together that the door opens freely.',
      ],
      plus: [
        'Быстрая проба помогает выйти из долгого выбора, а тщательная проверка показывает, во что обойдётся ошибка.',
        'A quick trial can move a long search forward. A careful check can reveal what a mistake would cost.',
      ],
      risk: [
        'Спешка может оставить обоих с неудобной покупкой. Если проверка растёт без ясной причины, другой может решить, что обсуждение никогда не закончится.',
        'Haste may leave both of you with an awkward purchase. If the checklist keeps growing without a clear reason, the other person may feel the decision will never happen.',
      ],
      first: [
        'Назовите условие, по которому готовы решить. «Если после разметки дверь свободно откроется, этот размер мне подходит».',
        'Name the check that lets you decide. “If the door opens freely once we mark the footprint, that size works for me.”',
      ],
      second: [
        'Предложите быструю проверку без оплаты и дождитесь согласия обоих. «Размечу размер лентой. Проверим дверь вместе и тогда решим, заказывать ли».',
        'Offer a quick trial before spending money and wait for both to agree. “I’ll mark the footprint with tape. Let’s check the door together, then decide whether to order.”',
      ],
    },
  ],
}
