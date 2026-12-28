import type { PilotItem } from './bank-depth-items'

/** R1 проверяется отдельно. В HON сохранено направление действующих обратных пунктов. */
export const reserveItems: readonly PilotItem<'RES_AFF' | 'HON'>[] = [
  {
    id: 'RES_AFF-16',
    facet: 'Чужая радость',
    ru: 'Как часто, слушая, как знакомый радуется своей удаче, вы сами начинаете испытывать радость?',
    en: 'How often do you start to feel happy as you listen to someone you know celebrate their good luck?',
    review: 'Удача выгодна и вам. Когда изменилось ваше настроение? Отличить от мысленного одобрения.',
  },
  {
    id: 'RES_AFF-17',
    facet: 'Заразительный смех',
    ru: 'Как часто вам становится весело от чужого смеха, даже если вы не слышали шутки?',
    en: 'How often does hearing someone laugh put you in a playful mood even when you missed the joke?',
    review: 'Улыбка из вежливости, смешное звучание. Что вы почувствовали сами, даже если внешне ничего не изменилось?',
  },
  {
    id: 'RES_AFF-18',
    facet: 'Восторг от открытия',
    ru:
      'Как часто вам передаётся восторг человека, который показывает вам свою находку, хотя сама находка вам малоинтересна?',
    en:
      'How often do you share someone’s excitement when they show you a discovery that holds little interest for you?',
    review: 'Предмет всё-таки заинтересовал или хотелось поддержать человека. Что именно понравилось в тот момент?',
  },
  {
    id: 'RES_AFF-19',
    facet: 'Облегчение',
    ru:
      'Как часто вам тоже становится легче, когда собеседник с облегчением рассказывает, что его трудность разрешилась?',
    en:
      'How often do you feel relieved yourself when someone tells you with relief that a problem of theirs has been resolved?',
    review: 'Закончилась собственная тревога за исход. Что вы чувствовали до разговора, знали ли о трудности?',
  },
  {
    id: 'RES_AFF-20',
    facet: 'Спокойствие рядом',
    ru: 'Как часто вы сами успокаиваетесь, когда слышите, как голос собеседника после волнения становится спокойнее?',
    en: 'How often do you start to feel calmer as you hear someone’s voice settle after they have been upset?',
    review: 'Исчез общий источник напряжения или закончился конфликт. Что изменилось вокруг в этот момент?',
  },
  {
    id: 'HON-16',
    facet: 'Раскрытие интереса',
    ru:
      'Как часто, советуя что-то знакомому, вы намеренно скрываете свою выгоду от его выбора, чтобы он охотнее последовал совету?',
    en:
      'How often do you deliberately hide what you stand to gain from a friend’s choice to make them more likely to follow your advice?',
    review:
      'Выгода очевидна обеим сторонам или о ней стало известно позднее. Что собеседник уже знал к моменту совета?',
  },
  {
    id: 'HON-17',
    facet: 'Доступ к общей возможности',
    ru:
      'Как часто вы намеренно задерживаете общую информацию о свободном месте, чтобы успеть занять его раньше остальных?',
    en:
      'How often do you deliberately delay sharing news of an opening with a group so you can claim it before anyone else?',
    review:
      'Не было обязанности передать сведения или действовал запрет. Для кого предназначалась информация и когда её можно было передать?',
  },
  {
    id: 'HON-18',
    facet: 'Обмен услугами',
    ru:
      'Как часто, договариваясь об обмене услугами, вы обещаете больше, чем собираетесь сделать, чтобы получить согласие?',
    en: 'How often do you promise more than you intend to do when trading favours so the other person will agree?',
    review:
      'Планы позже изменились. На что вы рассчитывали в момент договорённости? Отличить от неудачного прогноза времени.',
  },
  {
    id: 'HON-19',
    facet: 'Демонстрация достатка',
    ru:
      'Как часто вы упоминаете стоимость своего отдыха именно для того, чтобы произвести впечатление своим достатком?',
    en:
      'How often do you mention the cost of a leisure activity specifically to impress people with how much you can afford?',
    review:
      'Просили назвать цену или обсуждали общий бюджет. Что вы хотели сообщить о себе? Проверить доступность таких случаев.',
  },
  {
    id: 'HON-20',
    facet: 'Вес собственного голоса',
    ru:
      'Как часто при общем выборе вы считаете, что ваше мнение должно весить больше просто потому, что вы выше других по положению?',
    en:
      'How often do you think your opinion should carry more weight in a group decision simply because of your higher status?',
    review:
      'Есть особая ответственность или компетенция. Как были распределены полномочия? Сопоставить с №2177 и №2179.',
  },
]
