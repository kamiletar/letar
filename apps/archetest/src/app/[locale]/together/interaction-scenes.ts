import type { Kind } from './model'

export type Theme = 'contact' | 'feedback' | 'space' | 'decision' | 'trust' | 'pace'
export type Copy = [string, string]

// Первые темы получают небольшой приоритет при близкой выраженности черт.
export const scenes: Record<Kind, Record<Theme, Copy>> = {
  couple: {
    contact: [
      'Если оба готовы вернуться к разговору, договоритесь об одном сообщении. «Я напишу завтра к семи». При просьбе не писать оставьте инициативу попросившему.',
      'If you both want to talk again, agree to start with one message. “I’ll text by seven tomorrow.” If they asked not to be messaged, let them reach out.',
    ],
    space: [
      'Перед выходными выделите время вдвоём и время наедине. Скажите, когда снова встретитесь.',
      'Set aside both shared and solo time this weekend. Say when you’ll reconnect.',
    ],
    feedback: [
      'Начните с конкретного момента, который задел. «Вчера за ужином мне хотелось договорить. Выслушаешь меня сейчас?»',
      'Start with the moment that hurt. “At dinner yesterday I wanted to finish my thought. Could you hear me out now?”',
    ],
    trust: [
      'Обсудите одну границу приватности, например пересылку личных сообщений друзьям. Дождитесь взаимного согласия.',
      'Set one privacy boundary, such as checking before forwarding a private message to friends.',
    ],
    decision: [
      'Перед общими расходами каждый называет сумму, которую готов потратить. Выберите вариант, приемлемый для обоих.',
      'Before a shared purchase name a comfortable limit each. Choose a plan within both limits.',
    ],
    pace: [
      'Если важный разговор застал врасплох, договоритесь о времени продолжения и одной теме для начала.',
      'If a serious talk catches either of you off guard, agree on a time and one topic to start with.',
    ],
  },
  work: {
    feedback: [
      'В комментарии к черновику отделите обязательную правку от идеи. «Цифры нужны сегодня, заголовок можно оставить».',
      'Separate required edits from suggestions. “We need the figures today. The headline can stay.”',
    ],
    decision: [
      'До встречи запишите, кто предлагает варианты, кто выбирает и при каком условии решение стоит пересмотреть.',
      'Before the meeting write down who proposes, who decides and what could reopen the decision.',
    ],
    pace: [
      'Для первой версии выберите один критерий готовности. Сверьте результат до того, как вкладываться в детали.',
      'Agree on one acceptance criterion and check the first draft before investing in details.',
    ],
    contact: [
      'Если задача застряла, пришлите короткий статус. «Жду данные. До трёх покажу, что готово без них».',
      'When blocked, send a brief update. “Waiting for data. By three I’ll show what I have so far.”',
    ],
    space: [
      'Отметьте часы сосредоточенной работы в календаре и согласуйте канал для срочных вопросов.',
      'Block focus time on the calendar and choose a channel for urgent requests.',
    ],
    trust: [
      'После передачи задачи запишите результат, срок и полномочия. Обоим должно быть видно, кто может менять условия.',
      'After a handoff record the outcome, deadline and who can change the terms.',
    ],
  },
  family: {
    space: [
      'Перед визитом уточните удобное время и длительность. Оставьте возможность перенести встречу без объяснений.',
      'Before visiting agree on timing and length. Allow rescheduling without an explanation.',
    ],
    decision: [
      'Предлагая помощь родственнику, оставьте ему выбор. «Могу отвезти или заказать доставку. Что тебе удобнее?»',
      'Leave the choice with the person receiving help. “I can drive you or arrange delivery. Which works better?”',
    ],
    contact: [
      'Если родственник открыт к общению после неловкого звонка, можно написать «Я хочу продолжить, когда обоим будет удобно». При просьбе не писать оставьте инициативу ему.',
      'If your relative is open to talking after an awkward call, try “I’d like to continue when it works for us both.” If they asked not to be messaged, let them reach out.',
    ],
    trust: [
      'Прежде чем сообщить семейную новость другим родственникам, уточните, чем можно поделиться.',
      'Before passing family news along, check what the person is happy to share.',
    ],
    feedback: [
      'Если совет задел, обозначьте, какая помощь нужна. «Мне сейчас важно, чтобы ты просто выслушал».',
      'If advice stings, say which support would help. “Right now I could use a listening ear.”',
    ],
    pace: [
      'При распределении заботы о близких уточните, кто и в какие дни действительно свободен.',
      'When sharing care for a relative, check which days each person can actually cover.',
    ],
  },
  friends: {
    contact: [
      'Если приглашение уместно после паузы, начните просто. «Как насчёт ещё одной прогулки в субботу?» При просьбе не писать дождитесь инициативы друга.',
      'If an invitation is welcome after a quiet spell, keep it simple. “How about another walk on Saturday?” If your friend asked for no messages, let them reach out.',
    ],
    trust: [
      'Если друг поделился личным, уточните, что должно остаться между вами, прежде чем обсуждать это в компании.',
      'When a friend confides in you, check what should stay private before mentioning it in a group.',
    ],
    space: [
      'Оставьте приглашение открытым. «Я иду в парк в два. Присоединяйся, если будет настроение».',
      'Keep the invitation open. “I’m going to the park at two. Join me if you feel like it.”',
    ],
    feedback: [
      'Если шутка задела, обсудите её наедине. Назовите точную фразу и попросите в следующий раз обойти тему.',
      'If a joke hurt, bring it up privately. Name the phrase and ask to skip the topic next time.',
    ],
    decision: [
      'Прежде чем бронировать поездку, сверьте бюджеты в личной переписке и оставьте вариант отказаться.',
      'Before booking a trip compare budgets privately and leave room to opt out.',
    ],
    pace: [
      'Для спонтанной встречи назовите время, до которого ждёте ответ, и запасной день.',
      'For an impromptu meetup give a reply deadline and an alternate day.',
    ],
  },
  home: {
    pace: [
      'Выберите одно общее дело. Уточните, что значит «готово» и когда результат понадобится второму.',
      'Pick a shared chore. Define done and when the other person needs it finished.',
    ],
    decision: [
      'Разделите ответственность за покупки и уборку на неделю. Каждый выбирает дело, которое берёт целиком.',
      'Divide shopping and cleaning for a week. Each person picks one task to own end to end.',
    ],
    space: [
      'До приглашения гостей согласуйте время тишины и место, где можно побыть одному.',
      'Before inviting guests, agree on quiet hours and a place to be alone.',
    ],
    feedback: [
      'Вместо спора о чистоте назовите одну просьбу. «Давай вечером оставлять стол свободным для завтрака».',
      'Make one request about cleaning. “Let’s clear the table at night so it’s ready for breakfast.”',
    ],
    trust: [
      'Согласуйте лимит общей покупки и где будете отмечать расходы.',
      'Set a limit for shared purchases and choose where to record expenses.',
    ],
    contact: [
      'Если спор о домашних делах затянулся, сделайте паузу. Если оба готовы, вернитесь к одному пункту после ужина.',
      'If a disagreement over chores drags on, take a break. If you’re both ready, revisit one task after dinner.',
    ],
  },
}

// Одна и та же динамика проявляется по-разному дома, в группе друзей и на работе.
export const pitfalls: Record<Kind, Record<Theme, Copy>> = {
  couple: {
    contact: ['Молчать в ответ, чтобы проверить, кто первым напишет.', 'Going silent to test who reaches out first.'],
    feedback: [
      'Требовать объяснений за всю паузу, когда разговор только возобновился.',
      'Demanding an explanation for the whole silence just as contact resumes.',
    ],
    trust: [
      'Считать доступ к переписке обязательным доказательством доверия.',
      'Treating access to private messages as proof of trust.',
    ],
    decision: [
      'Принимать уступку в одном вопросе за согласие на все будущие решения.',
      'Taking one concession as consent to all future decisions.',
    ],
    pace: [
      'Пытаться решить все накопившиеся разногласия за один вечер.',
      'Trying to resolve every disagreement in one evening.',
    ],
    space: [
      'Отменять время наедине каждый раз, когда второй скучает.',
      'Giving up time alone every time the other person misses you.',
    ],
  },
  friends: {
    contact: [
      'Начинать встречу после паузы с подсчёта, кто чаще писал.',
      'Starting a reunion by counting who texted more.',
    ],
    feedback: [
      'Разбирать неловкую шутку в общем чате без согласия друга.',
      'Debating a hurtful joke in the group chat without permission.',
    ],
    trust: ['Пересказывать доверенную историю общим знакомым.', 'Sharing a confidence with mutual friends.'],
    decision: [
      'Бронировать поездку до явного согласия обоих на расходы.',
      'Booking a trip before both agree on the cost.',
    ],
    pace: [
      'Считать отказ от спонтанной встречи отказом от дружбы.',
      'Reading a declined last-minute invitation as rejection of the friendship.',
    ],
    space: [
      'Требовать подробного объяснения каждого пропущенного приглашения.',
      'Asking for a detailed explanation of every missed invitation.',
    ],
  },
  work: {
    contact: [
      'Подменять согласованную сверку потоком сообщений о статусе.',
      'Replacing an agreed check-in with a stream of status requests.',
    ],
    feedback: [
      'Обсуждать качества автора вместо конкретного места в черновике.',
      'Commenting on the author’s personality instead of the draft.',
    ],
    trust: [
      'Менять условия сдачи после передачи задачи без обсуждения.',
      'Changing acceptance criteria after handoff without discussing it.',
    ],
    decision: [
      'Поручать результат и оставлять все решения за собой.',
      'Delegating an outcome while retaining every decision.',
    ],
    pace: [
      'Добавлять правки в последний момент без пересмотра срока.',
      'Adding last-minute revisions without revisiting the deadline.',
    ],
    space: [
      'Объявлять любое сообщение срочным и прерывать работу ради ответа.',
      'Marking every message urgent and interrupting work for a reply.',
    ],
  },
  family: {
    contact: [
      'Просить родственников передать претензию и ждать ответа через них.',
      'Sending a complaint through relatives and waiting for them to relay a reply.',
    ],
    feedback: [
      'Сравнивать выбор близкого с решениями других членов семьи.',
      'Comparing a relative’s choices with those of other family members.',
    ],
    trust: [
      'Решать за другого, что можно рассказать всей семье.',
      'Deciding for someone else what the whole family can hear.',
    ],
    decision: [
      'Договариваться о помощи за человека без его участия.',
      'Arranging help without involving the person receiving it.',
    ],
    pace: [
      'Считать свободное время родственника заранее доступным.',
      'Assuming a relative’s free time is always available.',
    ],
    space: ['Приезжать без предупреждения после просьбы о тишине.', 'Visiting unannounced after a request for quiet.'],
  },
  home: {
    contact: [
      'Копить мелкие претензии до большого спора об одной вещи.',
      'Saving small complaints for a big argument over one thing.',
    ],
    feedback: [
      'Использовать «ты всегда» при разговоре об одном забытом деле.',
      'Using “you always” about one forgotten chore.',
    ],
    trust: [
      'Покупать за общие деньги то, что ещё обсуждается.',
      'Spending shared money on a purchase still under discussion.',
    ],
    decision: [
      'Отдавать одному и само дело, и напоминания обо всех остальных делах.',
      'Giving one person a chore plus the job of tracking everyone else’s tasks.',
    ],
    pace: [
      'Переделывать всё за другого, пока согласованный срок ещё впереди.',
      'Redoing the other person’s work before the agreed deadline.',
    ],
    space: ['Приглашать гостей, не сверив планы на вечер.', 'Inviting guests without checking evening plans.'],
  },
}

// Если первая договорённость сорвалась, у пары остаётся понятный следующий шаг.
export const recovery: Record<Theme, Copy> = {
  contact: [
    'Кто обещал написать, выходит на связь в согласованное время или сообщает о переносе. Если ответа нет, дайте другому время. Просьба не писать отменяет прежнюю договорённость.',
    'Whoever promised to reach out checks in at the agreed time or says they need longer. If there’s no reply, give the other person time. A request for no messages overrides the earlier plan.',
  ],
  pace: [
    'Если не успеваете, откажитесь от части задачи и назовите новый срок для самого важного.',
    'If time runs short, narrow the task and agree on a new deadline for the essential part.',
  ],
  trust: [
    'Если по-разному помните обещание, запишите, что каждый готов сделать сейчас, и сверьте формулировки.',
    'If memories differ, each write what you can commit to now and compare the wording.',
  ],
  decision: [
    'Если один сомневается, отложите необратимый шаг. Каждый называет одно условие, при котором готов попробовать.',
    'If either is unsure, delay irreversible steps. Each name a condition for trying.',
  ],
  feedback: [
    'Если обсуждение застопорилось, запишите по одному примеру и вернитесь только к одному из них в удобное обоим время.',
    'If feedback stalls, write down one example each and revisit just one at a time that suits both.',
  ],
  space: [
    'Если пауза нужна дольше, предложите новое время. Уважайте явную просьбу побыть в тишине.',
    'If you need longer, suggest a new time. Respect an explicit request for space.',
  ],
}

export const pauseScenes: Record<Kind, { title: Copy; quiet: Copy; direct: Copy; risk: Copy }> = {
  couple: {
    title: ['Когда прямой вопрос встречает тишину', 'When a direct question meets silence'],
    risk: [
      'Один может продолжать спор мысленно, пока второй ждёт хоть какого-то отклика. Чем дольше пауза, тем труднее заговорить. Попытка немедленно всё выяснить может усилить это напряжение.',
      'One of you may replay the disagreement while the other waits for a sign. The longer the pause, the harder it can be to speak. Pressing for an answer can increase the tension.',
    ],
    quiet: [
      'Если готовы продолжить и собеседник открыт к контакту, начните с одной строки. «Мне трудно начать, но я хочу поговорить».',
      'If you’re ready to continue and the other person is open to contact, start with one line. “It’s hard to start, but I want to talk.”',
    ],
    direct: [
      'Если оба готовы к сверке, договоритесь, кто напишет первым. Если прозвучало «Не пиши, я выйду на связь», оставьте первый шаг тому, кто попросил.',
      'If you both want to check in, agree on who will reach out. If you hear “Don’t message me, I’ll reach out,” let that person make the first move.',
    ],
  },
  work: {
    title: ['Когда после замечаний нет ответа', 'When feedback goes unanswered'],
    risk: [
      'Короткое замечание по работе может прозвучать как оценка способностей. Пока один переделывает всё молча, второй теряет представление о сроке и чаще спрашивает о готовности.',
      'A brief edit can feel like a judgement of ability. While one quietly reworks everything, the other loses track of the deadline and asks for more updates.',
    ],
    quiet: [
      'Подтвердите получение до исправления. «Вижу замечания. К трём пришлю вариант и отмечу спорное место».',
      'Acknowledge before editing. “Got your notes. I’ll send a draft by three and flag what’s unclear.”',
    ],
    direct: [
      'Назовите одну нужную правку и время следующей сверки. «Остальное подходит. Давай посмотрим в три».',
      'Name one required change and a check-in. “The rest works. Let’s look at three.”',
    ],
  },
  friends: {
    title: ['Когда после шутки пропадает контакт', 'When a joke is followed by silence'],
    risk: [
      'Один может опасаться неловкого объяснения, а второй воспринимать паузу как обиду и требовать ответа в общем чате. Публичность может усилить неловкость.',
      'One may dread an awkward explanation. The other may read the pause as resentment and press for a reply in public, making things harder.',
    ],
    quiet: [
      'Перейдите в личные сообщения. «Хочу объяснить, что меня задело, когда останемся вдвоём».',
      'Switch to a private message. “I’d like to explain what hurt when it’s just us.”',
    ],
    direct: [
      'Если друг открыт к общению, предложите поговорить наедине. «Если захочешь вернуться к той шутке, я выслушаю». При просьбе не писать дождитесь его сообщения.',
      'If your friend is open to contact, offer to talk privately. “If you want to come back to that joke, I’ll listen.” If they asked for no messages, wait for them to reach out.',
    ],
  },
  family: {
    title: ['Когда совет звучит как критика', 'When advice sounds like criticism'],
    risk: [
      'В ответ на прямой совет человек может перестать делиться планами. Близкие видят меньше и начинают расспрашивать настойчивее.',
      'Direct advice may prompt someone to share fewer plans. Relatives see less and may start pressing for details.',
    ],
    quiet: [
      'Сразу обозначьте границу. «Я расскажу, как всё прошло. Обсуждать решение пока трудно».',
      'Set a limit. “I’ll tell you how it went. Discussing the decision is hard right now.”',
    ],
    direct: [
      'Перед советом предложите выбор. «Мне выслушать или помочь найти решение?»',
      'Offer a choice. “Would you like me to listen or help solve it?”',
    ],
  },
  home: {
    title: ['Когда бытовая просьба остаётся без ответа', 'When a household request goes unanswered'],
    risk: [
      'Напоминание может показаться упрёком. Пока один откладывает ответ, второй может решить, что его игнорируют, и повторять просьбу всё жёстче.',
      'A reminder may sound like blame. A delayed reply can look like being ignored and lead to sharper reminders.',
    ],
    quiet: [
      'Назовите посильный срок. «Вижу, что мешает. Уберу после ужина».',
      'Give a realistic time. “I see it’s in the way. I’ll put it away after dinner.”',
    ],
    direct: [
      'Уточните, что требуется и почему. «Мне нужен свободный стол к восьми для работы».',
      'Say what you need and why. “I need the table clear by eight for work.”',
    ],
  },
}
