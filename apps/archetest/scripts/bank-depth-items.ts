/** D1. Редакторские пробы не входят в текст карточки. ID сохраняем при перестановке. */
export const depthCodes = ['INA', 'HYI', 'AAX', 'AAV', 'RES_PHYS', 'SPEC_INT'] as const
export type DepthCode = typeof depthCodes[number]

export interface PilotItem<Code extends string> {
  id: `${Code}-${number}`
  facet: string
  ru: string
  en: string
  review: string
}

export const depthItems: readonly PilotItem<DepthCode>[] = [
  {
    id: 'INA-13',
    facet: 'Видимое уточнение',
    ru: 'Как часто при заполнении знакомой формы вы пропускаете выделенную подсказку рядом с полем?',
    en: 'How often do you miss a highlighted hint next to a field on a familiar form?',
    review: 'Не видна часть экрана или непонятна подсказка. Чем случай отличается от обычного пропуска детали в №2127?',
  },
  {
    id: 'INA-14',
    facet: 'Смена говорящего',
    ru: 'Как часто в небольшой группе вы теряете нить разговора при смене говорящего, хотя всех хорошо слышно?',
    en:
      'How often do you lose track of a small group discussion when the speaker changes, even though you can hear everyone clearly?',
    review:
      'Наложение реплик или незнакомый язык. В какой момент потерялась нить и что менялось по сравнению с разговором вдвоём в №2129?',
  },
  {
    id: 'INA-15',
    facet: 'Отложенное намерение',
    ru: 'Как часто вы выключаете напоминание и тут же забываете, что собирались сделать?',
    en: 'How often do you dismiss a reminder and immediately forget what you were going to do?',
    review: 'Сознательно отложили дело или сработало чужое напоминание. Что вы помнили сразу после сигнала?',
  },
  {
    id: 'INA-16',
    facet: 'Действие по привычке',
    ru: 'Как часто, идя пешком, вы по привычке сворачиваете на знакомый маршрут, хотя собирались пойти другим путём?',
    en: 'How often do you turn your usual way out of habit when you meant to take a different route on foot?',
    review: 'Решение изменилось по пути. Когда вы заметили поворот и какой выбор сделали до него?',
  },
  {
    id: 'INA-17',
    facet: 'Точка возврата',
    ru: 'Как часто после короткого перерыва в знакомом деле вы не можете вспомнить, какой шаг уже выполнили?',
    en: 'How often do you come back from a short break in a familiar task and forget which step you have already done?',
    review: 'Шаги плохо различимы. Как вы поняли, на чём остановились? Сравнить с удержанием двух указаний в INA-11.',
  },
  {
    id: 'INA-18',
    facet: 'Сохранение правила',
    ru: 'Как часто при сортировке вы незаметно для себя возвращаетесь к старому правилу, хотя новое вам понятно?',
    en: 'How often do you slip back into the old way of sorting things even though you understand the new rule?',
    review: 'Не было смены правила или оно противоречиво. Что вы сортировали и какое правило применили?',
  },
  {
    id: 'INA-19',
    facet: 'Подготовка к началу',
    ru: 'Как часто, уже начав знакомое дело, вы обнаруживаете, что забыли подготовить что-то необходимое?',
    en: 'How often do you start a familiar task and then realize you forgot to get something ready for it?',
    review:
      'Не хватило материалов или изменились требования. Что именно можно было подготовить до начала? Сравнить с потерянной вещью в №2133.',
  },
  {
    id: 'INA-20',
    facet: 'Слежение за временем',
    ru: 'Как часто вы пропускаете заранее выбранное время начала дела, потому что перестаёте следить за временем?',
    en: 'How often do you miss the time you set to start a task because you lose track of time?',
    review:
      'Другое дело затянулось по необходимости. Что происходило, пока приближалось выбранное время? Отличить от намеренной отсрочки в №2132.',
  },
  {
    id: 'HYI-13',
    facet: 'Неподвижная пауза',
    ru:
      'Как часто, стоя на месте во время короткой беседы, вы начинаете переминаться, потому что трудно стоять спокойно?',
    en:
      'How often do you start shifting from foot to foot during a short conversation because it is hard to stand still?',
    review: 'Боль, холод или тесная обувь. Что побуждало двигаться? Сопоставить с ходьбой в HYI-10.',
  },
  {
    id: 'HYI-14',
    facet: 'Вставка в чужую реплику',
    ru:
      'Как часто вы начинаете рассказывать свой пример, пока собеседник ещё рассказывает свой, хотя хотели дождаться паузы?',
    en:
      'How often do you start sharing your own example while someone is still telling theirs, even though you meant to wait for a pause?',
    review:
      'Собеседник пригласил дополнить или разговор допускает одновременные реплики. Как вы поняли, что его рассказ ещё шёл? Сравнить с №2142.',
  },
  {
    id: 'HYI-15',
    facet: 'Старт по сигналу',
    ru: 'Как часто в общей игре вы начинаете действовать до условленного сигнала, хотя помните правило старта?',
    en: 'How often do you start playing before the agreed signal in a group game even though you remember the rule?',
    review: 'Ложный сигнал или неясный старт. Что вы приняли за начало? Сравнить с ожиданием своей очереди в №2143.',
  },
  {
    id: 'HYI-16',
    facet: 'Темп движения',
    ru: 'Как часто на неспешной прогулке вдвоём вы невольно уходите вперёд, хотя собирались идти рядом?',
    en:
      'How often do you find yourself walking ahead on a leisurely walk with someone even though you meant to stay beside them?',
    review:
      'Разная длина шага или узкая дорожка. Как вы выбирали темп? Снять, если объясняет только физическая разница.',
  },
  {
    id: 'HYI-17',
    facet: 'Повторное нажатие',
    ru: 'Как часто вы снова нажимаете кнопку, хотя видите, что страница уже загружается после первого нажатия?',
    en: 'How often do you press a button again while a page is loading even though you can see the first press worked?',
    review:
      'Сбой сети, сомнение в срабатывании или случайный двойной клик. Что вы видели перед повторным нажатием? Сравнить с HYI-11.',
  },
  {
    id: 'HYI-18',
    facet: 'Незапланированный комментарий',
    ru: 'Как часто вы вслух комментируете то, что видите, прежде чем успеваете решить, хотите ли что-то сказать?',
    en:
      'How often do you comment out loud on something you see before you have time to decide whether to say anything?',
    review:
      'Привычка думать вслух или договорённость комментировать. Кому была адресована реплика и когда возникло решение сказать её?',
  },
  {
    id: 'HYI-19',
    facet: 'Опережение инструкции',
    ru: 'Как часто вы берётесь за задание, пока вам ещё объясняют условия, хотя собирались дослушать до конца?',
    en:
      'How often do you start a task while the instructions are still being explained even though you meant to listen to the end first?',
    review:
      'Показ подразумевает повторение за ведущим. С какого момента можно было приступать? Сравнить с потерей нити в №2129.',
  },
  {
    id: 'HYI-20',
    facet: 'Передача дела',
    ru:
      'Как часто вы сами берётесь за дело, которое договорились оставить другому, потому что трудно дождаться, пока он начнёт?',
    en:
      'How often do you take over a task you agreed to leave to someone else because it is hard to wait for them to start?',
    review:
      'Договор изменился, срок истекал или нужна была помощь. Что заставило приступить именно тогда? Отличить от стремления к контролю.',
  },
  {
    id: 'AAX-11',
    facet: 'Своё несогласие',
    ru:
      'Как часто после спокойного несогласия с близким человеком вы боитесь, что теперь он будет меньше дорожить вами?',
    en: 'How often do you fear that someone close to you will care less about you after you calmly disagree with them?',
    review:
      'Опасение нового спора или реальные угрозы. Каким вы представляли отношение человека к вам после разговора? Сравнить с паузой в №2148.',
  },
  {
    id: 'AAX-12',
    facet: 'Отказ в просьбе',
    ru: 'Как часто, отказав близкому человеку в небольшой просьбе, вы тревожитесь, что он от вас отдалится?',
    en:
      'How often do you worry that someone close to you will pull away after you turn down a small request from them?',
    review: 'Сожаление о неудобстве или страх наказания. Что именно могло измениться после отказа?',
  },
  {
    id: 'AAX-13',
    facet: 'Просьба о поддержке',
    ru:
      'Как часто, попросив близкого человека выслушать вас, вы боитесь, что из-за таких просьб он устанет от отношений?',
    en: 'How often do you worry that asking someone close to listen to you will make them tire of the relationship?',
    review:
      'Забота об усталости сегодня. На какой срок распространялось беспокойство? Отличить от нежелания зависеть в AAV.',
  },
  {
    id: 'AAX-14',
    facet: 'Собственная ошибка',
    ru: 'Как часто после небольшой оплошности рядом с близким человеком вы боитесь, что теперь он захочет отдалиться?',
    en: 'How often do you worry that someone close to you will pull away after you make a small mistake around them?',
    review: 'Стыд за ошибку или реальные последствия. Чего вы ожидали именно от этого человека?',
  },
  {
    id: 'AAX-15',
    facet: 'Возобновление контакта',
    ru:
      'Как часто после примирения с близким человеком вы всё ещё боитесь, что он решит прекратить отношения из-за ссоры?',
    en:
      'How often do you still fear that someone close to you will end the relationship over an argument after you have made up?',
    review:
      'Примирения фактически не было. Что дало понять, что ссора уже закончилась? Отличить от паузы до примирения в №2148.',
  },
  {
    id: 'AAX-16',
    facet: 'Неравная инициатива',
    ru:
      'Как часто, замечая, что вы чаще предлагаете встретиться, вы тревожитесь, что близкому человеку уже не нужны эти отношения?',
    en:
      'How often do you worry that someone close no longer wants to stay connected when you notice you suggest meeting up more often than they do?',
    review: 'Разница расписаний или явный отказ от контакта. На чём основывалось ваше предположение?',
  },
  {
    id: 'AAX-17',
    facet: 'Собственный успех',
    ru:
      'Как часто после важного для вас успеха вы боитесь, что перемены в вашей жизни отдалят от вас близкого человека?',
    en:
      'How often do you fear that someone close will grow distant because of changes in your life after a personal success?',
    review:
      'Предстоящий переезд или прямой конфликт интересов. О какой перемене вы думали? Если нет таких случаев, проверить пропуск.',
  },
  {
    id: 'AAX-18',
    facet: 'Изменение привычки',
    ru: 'Как часто вы тревожитесь, что чувства близкого человека остыли, если он прощается с вами иначе, чем обычно?',
    en: 'How often do you worry that someone close to you cares less when the way you usually say goodbye changes?',
    review: 'Отсутствие ритуала или спешка. Что именно поменялось? Проверить отличие от короткого сообщения в №2145.',
  },
  {
    id: 'AAX-19',
    facet: 'Разные предпочтения',
    ru:
      'Как часто, узнав, что близкому человеку не нравится ваше любимое занятие, вы боитесь, что ему станет неинтересно с вами?',
    en:
      'How often do you fear that someone close will lose interest in you when you learn they dislike an activity you love?',
    review: 'Грусть об отсутствии общего занятия. Что могло измениться для ваших отношений в целом?',
  },
  {
    id: 'AAX-20',
    facet: 'Новая самостоятельность другого',
    ru:
      'Как часто вы боитесь, что станете меньше значить для близкого человека, когда он учится делать что-то без вашей помощи?',
    en:
      'How often do you worry you will matter less to someone close when they learn to do something without your help?',
    review:
      'Потеря роли или полезного дела. Чего стало бы не хватать, если бы ваши отношения остались такими же тёплыми?',
  },
  {
    id: 'AAV-11',
    facet: 'Поиск утешения',
    ru:
      'Как часто, когда хочется утешения, вы не обращаетесь к близкому человеку, потому что вам неуютно нуждаться в нём?',
    en: 'How often do you hold back from seeking comfort from someone close because needing them feels uncomfortable?',
    review:
      'Человек недоступен или хочется побыть одному. Чего хотелось в тот момент? Сравнить с отказом от уже предложенной помощи в №2156.',
  },
  {
    id: 'AAV-12',
    facet: 'Радостная новость',
    ru:
      'Как часто вы откладываете разговор о хорошей новости, потому что неловко показать близкому человеку, как важна его реакция?',
    en:
      'How often do you put off sharing good news because you feel uneasy showing someone close how much their reaction matters to you?',
    review: 'Не любите хвастаться или новость ещё не подтверждена. Что хотелось оставить при себе?',
  },
  {
    id: 'AAV-13',
    facet: 'Слова о разлуке',
    ru:
      'Как часто при встрече вы умалчиваете о том, что скучали, потому что трудно показать близкому человеку, как вам его не хватало?',
    en:
      'How often do you hold back from telling someone close you missed them because it feels hard to admit how much you wanted them there?',
    review:
      'Непривычная фраза или не скучали. Что вам хотелось передать при встрече? Сравнить с проявлением нежности в №2163.',
  },
  {
    id: 'AAV-14',
    facet: 'Доверие в мелочах',
    ru:
      'Как часто вы забираете обратно порученное близкому человеку дело, потому что вам неуютно зависеть от него даже в мелочах?',
    en:
      'How often do you take back a small task you entrusted to someone close because relying on them feels uncomfortable?',
    review:
      'Сомнение в качестве работы или нарушенный срок. Что побудило изменить договорённость? Сравнить с нетерпением в HYI-20.',
  },
  {
    id: 'AAV-15',
    facet: 'После откровенности',
    ru:
      'Как часто после откровенного разговора, в котором вас поняли, вы реже общаетесь с близким человеком из-за чувства уязвимости?',
    en:
      'How often do you cut back on contact because you feel exposed after opening up to someone close who responded with understanding?',
    review:
      'Усталость после общения. Что изменилось в контакте уже после разговора? Отличить от нежелания начинать его в №2155.',
  },
  {
    id: 'AAV-16',
    facet: 'Выражение благодарности',
    ru:
      'Как часто вы преуменьшаете значение поддержки близкого человека, потому что вам неловко показать, насколько вы в ней нуждались?',
    en:
      'How often do you downplay how much someone’s support helped because you feel uneasy showing them how much you needed it?',
    review: 'Скромность или страх оказаться должником. Что мешало сказать о помощи прямо?',
  },
  {
    id: 'AAV-17',
    facet: 'Совместный выбор',
    ru: 'Как часто вы обходитесь без желанного совета близкого человека, чтобы не зависеть от его мнения?',
    en:
      'How often do you decide against asking someone close for advice you would like to have because you want to avoid relying on their judgement?',
    review: 'Право на самостоятельное решение или нехватка времени. О чём хотелось посоветоваться и что помешало?',
  },
  {
    id: 'AAV-18',
    facet: 'Ответ на доверие',
    ru:
      'Как часто в ответ на откровенность близкого человека вы переходите к практическим советам, чтобы избежать ощущения близости?',
    en:
      'How often do you switch to practical advice when someone opens up to you because you want to avoid feeling emotionally close?',
    review: 'Прямой запрос совета или привычный способ поддержать. Чего хотелось добиться советом? Сравнить с №2158.',
  },
  {
    id: 'AAV-19',
    facet: 'Личный смысл',
    ru:
      'Как часто вы оставляете при себе историю дорогой вам вещи, чтобы не сближаться с близким человеком ещё сильнее?',
    en:
      'How often do you keep the story behind a cherished object to yourself because sharing it would bring you closer to someone than you want?',
    review: 'Нечего рассказывать, история принадлежит другому или нет повода. Что вы хотели сохранить в тайне?',
  },
  {
    id: 'AAV-20',
    facet: 'Восстановление контакта',
    ru:
      'Как часто вы откладываете первый шаг к желанному примирению, потому что трудно показать, как вам нужны эти отношения?',
    en:
      'How often do you delay taking the first step towards a reconciliation you want because it feels hard to show how much you need the relationship?',
    review:
      'Ещё не остыли, нужна безопасность или боитесь отказа. Что мешало сделать первый шаг? Сопоставить с тревогой AAX.',
  },
  {
    id: 'RES_PHYS-11',
    facet: 'Позднее замечание · поза',
    ru: 'Как часто вы замечаете, что сидели в неудобной позе, только когда встаёте?',
    en: 'How often do you only notice you were sitting in an uncomfortable position when you stand up?',
    review: 'Ощущение впервые появилось при движении. Когда начался дискомфорт и когда вы обратили на него внимание?',
  },
  {
    id: 'RES_PHYS-12',
    facet: 'Позднее замечание · жажда',
    ru: 'Как часто вы понимаете, что давно хотите пить, только при виде воды?',
    en: 'How often does seeing water make you realize you have been thirsty for a while?',
    review: 'Вид воды сам вызвал желание пить. Что вы замечали до этого? Сравнить с пропущенной едой в №2104.',
  },
  {
    id: 'RES_PHYS-13',
    facet: 'Позднее замечание · тепло',
    ru: 'Как часто, снимая верхнюю одежду, вы обнаруживаете, что вам уже давно жарко?',
    en: 'How often do you realize only when taking off a coat or jacket that you have felt too warm for a while?',
    review:
      'Жара появилась лишь при входе в помещение. Когда стало жарко? Отличить от невозможности снять одежду раньше.',
  },
  {
    id: 'RES_PHYS-14',
    facet: 'Позднее замечание · напряжение',
    ru: 'Как часто, расслабив плечи, вы только тогда замечаете, что долго держали их напряжёнными?',
    en: 'How often do you only notice you have been holding your shoulders tense when you relax them?',
    review: 'Упражнение или удержание груза. Что вы делали до расслабления и как узнали о напряжении?',
  },
  {
    id: 'RES_PHYS-15',
    facet: 'Позднее замечание · утомление',
    ru: 'Как часто вы понимаете, что уже давно устали физически, только когда заканчиваете обычные домашние дела?',
    en:
      'How often do you realize only after finishing your usual chores that you have been physically tired for a while?',
    review: 'Усталость возникла в конце или было скучно. Какие ощущения были до завершения дела?',
  },
  {
    id: 'RES_PHYS-16',
    facet: 'Отсрочка · смена позы',
    ru: 'Как часто вы остаётесь в неудобной позе, хотя уже заметили неудобство и можете легко сесть иначе?',
    en:
      'How often do you stay in an uncomfortable position after noticing it even though you can easily shift in your seat?',
    review: 'Смена позы мешала бы делу. Когда у вас появилась возможность пересесть? Сопоставить с RES_PHYS-11.',
  },
  {
    id: 'RES_PHYS-17',
    facet: 'Отсрочка · глоток воды',
    ru: 'Как часто вы откладываете глоток воды, хотя уже чувствуете жажду и вода под рукой?',
    en: 'How often do you put off taking a sip when you already feel thirsty and water is within reach?',
    review: 'Нельзя пить сейчас или вода не подходит. Что мешало сделать глоток? Сопоставить с RES_PHYS-12.',
  },
  {
    id: 'RES_PHYS-18',
    facet: 'Отсрочка · темп',
    ru: 'Как часто на прогулке в одиночку вы сохраняете прежний темп, хотя уже хочется передохнуть и спешить некуда?',
    en:
      'How often do you keep up your pace on a walk alone when you already feel like resting and have no need to hurry?',
    review: 'Тренировка, погода или негде остановиться. Что определяло темп? Сравнить с усталостью группы в №2098.',
  },
  {
    id: 'RES_PHYS-19',
    facet: 'Отсрочка · отдых для глаз',
    ru: 'Как часто вы продолжаете смотреть на экран, хотя уже чувствуете усталость глаз и можете сделать перерыв?',
    en: 'How often do you keep looking at a screen when your eyes already feel tired and you are free to take a break?',
    review: 'Срочное сообщение, неудобно остановить просмотр или ждут ответа. Когда можно было отвести взгляд?',
  },
  {
    id: 'RES_PHYS-20',
    facet: 'Отсрочка · свободная пауза',
    ru:
      'Как часто в свободную минуту вы берётесь за следующее домашнее дело, хотя уже чувствуете физическую усталость?',
    en: 'How often do you start another chore in a spare moment even though you already feel physically tired?',
    review:
      'Обязанность ухаживать за кем-то или чувство вины. Насколько свободной была эта минута? Отличить от незаслуженного отдыха в №2197.',
  },
  {
    id: 'SPEC_INT-12',
    facet: 'Возвращение после паузы',
    ru: 'Как часто после нескольких дней перерыва вы по собственной инициативе возвращаетесь к тому же увлечению?',
    en: 'How often do you return to the same interest of your own accord after a break of several days?',
    review:
      'Занятие по расписанию или обязательство. Что побудило вернуться? Если перерывов не было, проверить пропуск.',
  },
  {
    id: 'SPEC_INT-13',
    facet: 'Собственный вопрос',
    ru: 'Как часто вы сами придумываете новый вопрос по любимой теме, когда уже нашли ответ на предыдущий?',
    en:
      'How often do you come up with a new question about a favourite topic once you have answered your previous one?',
    review:
      'Учебное задание или вопрос задан другим. Откуда взялся следующий вопрос? Сравнить с началом новой темы в №2124.',
  },
  {
    id: 'SPEC_INT-14',
    facet: 'Тонкие различия',
    ru: 'Как часто вы ради интереса сравниваете похожие примеры из любимой области, чтобы уловить тонкие различия?',
    en: 'How often do you compare similar examples in an area you love just to spot subtle differences?',
    review:
      'Нужно выбрать покупку или выполнить проверку. Зачем хотелось разобраться в различиях? Отличить занятие от уровня знаний в №2120.',
  },
  {
    id: 'SPEC_INT-15',
    facet: 'Узнавание в другом контексте',
    ru: 'Как часто какая-нибудь повседневная мелочь неожиданно напоминает вам о любимой теме?',
    en: 'How often does an everyday detail unexpectedly remind you of a favourite topic?',
    review:
      'Специально ищете для работы или постоянно видите рекламу. Какая деталь напомнила о теме и как возникла связь?',
  },
  {
    id: 'SPEC_INT-16',
    facet: 'Своя подборка',
    ru: 'Как часто вы по собственному желанию пополняете подборку находок по любимой теме?',
    en: 'How often do you choose to add to a personal collection of things you have found about a favourite topic?',
    review: 'Автоматическое сохранение, рабочий архив или привычка собирать всё. Что вы решили оставить и зачем?',
  },
  {
    id: 'SPEC_INT-17',
    facet: 'Развитие замысла',
    ru: 'Как часто в свободную минуту вы мысленно продолжаете любимое занятие, пока не можете к нему вернуться?',
    en: 'How often do you carry on with a favourite activity in your mind when you have a free moment away from it?',
    review: 'Тревога о незавершённом деле. Что занимало ваши мысли и хотели ли вы об этом думать?',
  },
  {
    id: 'SPEC_INT-18',
    facet: 'Повтор для удовольствия',
    ru:
      'Как часто вы возвращаетесь к хорошо знакомой части своего увлечения просто ради удовольствия от самого процесса?',
    en: 'How often do you revisit a familiar part of an interest simply because you enjoy the process?',
    review:
      'Тренировка по требованию или снижение тревоги. Что давало повторение? Проверить различие между удовольствием и интенсивностью.',
  },
  {
    id: 'SPEC_INT-19',
    facet: 'Переход к другому приятному делу',
    ru:
      'Как часто вам трудно переключиться с любимого занятия на другое, которое вы тоже ждали, хотя сейчас удобно остановиться?',
    en:
      'How often is it hard to switch from a favourite activity to another one you looked forward to even at a convenient stopping point?',
    review:
      'Увлечение не позволяло прерваться или другое дело стало непривлекательным. Где была удобная точка остановки? Отличить от внешнего прерывания в №2119.',
  },
  {
    id: 'SPEC_INT-20',
    facet: 'Возвращение мыслей после переключения',
    ru: 'Как часто мысли против воли возвращаются к любимой теме, когда вы уже по своему выбору занялись другим делом?',
    en:
      'How often do your thoughts drift back to a favourite topic against your wishes after you have chosen to do something else?',
    review:
      'Свободное фантазирование или необходимость запомнить мысль. О чём хотелось думать в тот момент? Сопоставить с желанным продолжением в SPEC_INT-17.',
  },
]
