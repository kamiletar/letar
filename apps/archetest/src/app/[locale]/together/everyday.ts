// Строки соответствуют темам домашнего банка. Внутри каждой — пары 00, 01, 02, 11, 12, 22.
const plans = [[[
  'Закрепим по делу за каждым и назовём по одному признаку, что оно закончено.',
  'Each takes one chore and names one sign it is done.',
], [
  'Оставим каждому постоянное дело, а уборку кухни будем выполнять по очереди.',
  'Keep one fixed chore each and take turns cleaning the kitchen.',
], [
  'У каждого своё дело. Если сил нет, попросим о разовой подмене до ужина.',
  'Each owns a task. If tired, request a one-off swap before dinner.',
], [
  'Запишем две обязанности и в понедельник поменяемся вместе с напоминаниями.',
  'Write down two tasks and swap them, reminders included, on Monday.',
], [
  'В понедельник поменяемся делами, вечером оставим право на обмен по силам.',
  'Swap tasks on Monday and allow an evening trade based on energy.',
], [
  'После ужина каждый оценит силы от нуля до пяти. При двух нулях отложим необязательное.',
  'Each rates energy from zero to five after dinner. Two zeros mean optional jobs wait.',
]], [[
  'За десять минут запишем общие расходы недели и оставим запас на неожиданности.',
  'Spend ten minutes listing shared costs and setting aside a buffer.',
], [
  'Наметим бюджет недели и сумму, выше которой нужна отдельная беседа.',
  'Set a weekly budget and a threshold for checking in.',
], [
  'Сначала отложим деньги на общие нужды, затем выделим каждому личную сумму.',
  'Cover shared costs first, then set aside personal spending money.',
], [
  'Запишем порог крупной покупки. До двух явных ответов общие деньги не тратим.',
  'Write down a large-purchase limit. Wait for two explicit answers before spending shared money.',
], [
  'Личные траты оставим свободными. Отдельно запишем порог обсуждения общих покупок.',
  'Keep personal spending free. Set a discussion threshold for shared purchases.',
], [
  'Сверим, хватает ли каждому личной суммы. Отчёт о мелких тратах не нужен.',
  'Check whether each personal allowance is enough. Skip itemised reports.',
]], [[
  'В четверг выберем план А и тихий запасной вариант. Утром сверим силы.',
  'Choose a plan and a quiet backup on Thursday. Check energy in the morning.',
], [
  'В четверг каждый предложит идею без брони. В субботу в 11 выберем или останемся дома.',
  'Share ideas on Thursday without booking. At 11 on Saturday choose or stay home.',
], [
  'В четверг забронируем только время. Утром выберем одно из двух мест.',
  'Reserve only the time on Thursday. Choose between two places in the morning.',
], [
  'За завтраком каждый предложит одну идею. Без общего желания день свободен.',
  'Each offers one idea over breakfast. Without mutual interest the day stays open.',
], [
  'Оставим свободными два часа и решим за завтраком, проводить ли их вместе.',
  'Keep two hours open and decide at breakfast whether to spend them together.',
], [
  'Сегодня выберем время встречи, а за час до неё сверим место и погоду.',
  'Set a time today and check the place and weather an hour before.',
]], [[
  'После работы дадим друг другу полчаса тишины. Затем обменяемся коротким приветствием.',
  'Take half an hour of quiet after work, then exchange a short greeting.',
], [
  'Сразу поздороваемся, через полчаса предложим пять минут на рассказ о дне.',
  'Say hello right away. After half an hour offer five minutes to talk about the day.',
], [
  'Отдохнём порознь двадцать минут, затем предложим чай вдвоём без обязательства говорить.',
  'Rest separately for twenty minutes, then offer tea with no need to talk.',
], [
  'Каждый расскажет по одной истории дня. Перед советом спросим, нужен ли он.',
  'Each tells one story from the day. Ask before offering advice.',
], [
  'За короткой прогулкой один расскажет о дне, другой выберет маршрут. Завтра поменяемся.',
  'On a short walk one tells a story and the other chooses the route. Swap tomorrow.',
], [
  'После работы каждый предложит одно короткое занятие. Выберем то, на что хватит сил обоим.',
  'Each suggests a short activity after work. Choose one you both have energy for.',
]], [[
  'Дадим каждому пять минут без перебиваний. В конце спросим, верно ли поняли.',
  'Offer five uninterrupted minutes each. Check what you heard.',
], [
  'Сначала спросим «Послушать или помочь делом?» и дождёмся выбора того, кому нужна забота.',
  'Ask “Listen or do something practical?” and wait for the recipient’s choice.',
], [
  'Предложим разговор или тишину. Если нужна тишина, дождёмся приглашения.',
  'Offer conversation or quiet. If quiet is preferred, wait for an invitation.',
], [
  'Попросим об одном конкретном деле и договоримся, когда оно нужно. Можно отказаться.',
  'Ask for one specific task with a time. Either can decline.',
], [
  'Уточним, можно ли снять одну задачу и оставить человеку время в одиночестве.',
  'Check whether taking one task off their hands and giving them space would help.',
], [
  'Заранее выберем знак «нужно побыть одному». Не будем требовать объяснений.',
  'Pick a signal for needing space. No explanations required.',
]], [[
  'До паузы выберем время и поставим два личных напоминания. В этот час оба отправим «+» или «⏸».',
  'Before a break set a time and two personal reminders. Both send “+” or “⏸” then.',
], [
  'Перед тишиной скажем «Вернёмся к теме в семь?» Если согласны оба, в семь обменяемся сообщениями.',
  'Before going quiet ask “Back to this at seven?” If both agree, exchange texts at seven.',
], [
  'Сейчас назовём один нерешённый вопрос. После паузы сверим, готовы ли обсуждать его десять минут.',
  'Name one unresolved question now. After a break check readiness for a ten-minute talk.',
], [
  'Каждый подтвердит, хочет ли вернуться к теме, и предложит удобное время.',
  'Each says whether to return to the topic and suggests a time.',
], [
  'Сверим готовность сейчас. Если одному нужен перерыв, до паузы выберем время следующего контакта.',
  'Check readiness now. If one needs a break, agree on the next contact time first.',
], [
  'Говорим по две минуты по очереди. По просьбе любого останавливаемся.',
  'Take turns speaking for two minutes each. Stop at either person’s request.',
]], [[
  'Спросим прямо и оставим место для «нет». При отказе сегодня к предложению не возвращаемся.',
  'Ask directly and leave room for no. After a refusal, drop the offer for today.',
], [
  'Спросим сейчас, удобно ли получить приглашение на пятницу. Решение можно дать позже.',
  'Ask now whether a Friday invitation is welcome. The decision can wait.',
], [
  'Зададим прямой вопрос один раз. Без ответа совместных планов не строим.',
  'Ask directly once. Without an answer, make no shared plans.',
], [
  'Предложим встречу за два дня и уточним, когда удобно дать ответ.',
  'Suggest meeting two days ahead and ask when a reply would be comfortable.',
], [
  'Оставим приглашение заранее. Укажем время, после которого каждый планирует вечер сам.',
  'Leave an early invitation with a time after which each makes separate plans.',
], [
  'Предложим встречу сообщением без напоминаний. Встречаемся только после двух явных «да».',
  'Send an invitation without reminders. Meet only after two clear yeses.',
]], [[
  'До приглашения гостей поделим подготовку и уборку, укажем время окончания.',
  'Before inviting guests divide preparation and cleanup and set an end time.',
], [
  'Сначала предложим встречу вне дома. Домашний вариант оставим на случай двух «да».',
  'Offer to meet outside first. Host at home only if both agree.',
], [
  'Сегодня гостей не зовём. Подберём другой вечер, когда обоим удобно принять их дома.',
  'Skip hosting today. Find another evening when both can welcome guests.',
], [
  'Каждый предложит одно место поблизости. Выберем то, откуда обоим удобно вернуться.',
  'Each suggests a nearby place. Choose one with an easy trip home for both.',
], [
  'Перенесём встречу и предложим гостям два места вне дома на выбор.',
  'Reschedule and offer guests two places away from home.',
], [
  'Сегодня откажемся от встречи и вместе решим, кто сообщит гостям.',
  'Decline today’s visit and agree who will tell the guests.',
]], [[
  'Запишем по одной мечте без оценки и выберем, какую обсудить ещё раз.',
  'Write down one dream each without judging it and pick one to revisit.',
], [
  'Первые пять минут мечтаем, потом проверяем только одно ограничение.',
  'Dream for five minutes, then check just one constraint.',
], [
  'Назовём желаемый результат и выберем маленькую обратимую пробу на неделю.',
  'Name the desired outcome and choose a small reversible trial for the week.',
], [
  'Каждый назовёт один доступный ресурс и одно ограничение. Сверим, что совпало.',
  'Each names one resource and one constraint. Compare what overlaps.',
], [
  'Сначала определим предел времени или затрат, затем один шаг в этих пределах.',
  'Set a time or cost limit first, then pick one step within it.',
], [
  'Каждый возьмёт по маленькому шагу. В пятницу сверим, что получилось.',
  'Take one small step each. Compare results on Friday.',
]], [[
  'Вечером по очереди покажем по одной вещи, если оба захотим.',
  'Take turns showing one creation tonight if you both wish.',
], [
  'Одному выделим время без отвлечений, другого попросим показать результат, когда будет удобно.',
  'Offer one person uninterrupted time and invite the other to show their work when ready.',
], [
  'Начнём с короткого показа, затем спросим, хочется ли попробовать вместе.',
  'Start with a short demonstration and ask whether to try together.',
], [
  'Выделим каждому по часу для своего увлечения и договоримся, кто подстрахует.',
  'Reserve an hour for each hobby and decide who will cover other tasks.',
], [
  'Разделим время на личный час и десять минут совместной пробы по желанию.',
  'Keep one private hour and offer an optional ten-minute trial together.',
], [
  'По очереди выберем занятие и покажем друг другу один простой приём.',
  'Take turns choosing an activity and teaching one simple technique.',
]], [[
  'Перед рассказом спросим «Хочешь, я послушаю?» Дадим возможность попросить другую помощь.',
  'Ask “Would you like me to listen?” Leave room for another kind of help.',
], [
  'Предложим два варианта — выслушать или взять одно дело. Выбор оставим получателю.',
  'Offer to listen or take one task. Let the recipient choose.',
], [
  'Спросим один раз, нужен ли слушатель или лучше дать время в одиночестве.',
  'Ask once whether a listener or time alone would help.',
], [
  'Прежде чем взяться за дело, уточним, какое действие сейчас действительно поможет.',
  'Before taking over, ask which action would actually help now.',
], [
  'Предложим снять конкретную задачу или дать тишину. Не будем выбирать за другого.',
  'Offer to take a specific task or give quiet. Avoid choosing for the other person.',
], [
  'Перед уходом уточним, нужно ли пространство или сейчас лучше остаться рядом.',
  'Before leaving, check if space or company would be more helpful.',
]]] as const

export function everydayPlan(index: number, a: number | null, b: number | null, lang: string) {
  if (a === null || b === null) { return undefined }
  const key = Math.min(a, b) * 10 + Math.max(a, b)
  return plans[index]?.[[0, 1, 2, 11, 12, 22].indexOf(key)]?.[lang === 'ru' ? 0 : 1]
}
