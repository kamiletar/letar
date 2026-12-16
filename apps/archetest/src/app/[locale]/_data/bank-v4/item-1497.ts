import type { BankChange } from './changes'

export const item1497: Extract<BankChange, { kind: 'replacement' }> = {
  kind: 'replacement',
  originalId: 'c15b40186288629de2cc67c8e',
  originalNumber: 1497,
  newId: 'v4-c15b40186288629de2cc67c8e',
  reason:
    'Вариант Б наблюдает уход из-за страха негативной оценки. Вежливость и нехватка времени тоже могут объяснить уход, поэтому мотив назван явно.',
  scenario:
    'Вы пришли в парикмахерскую и попросили «как обычно». Мастер сделал(а) по-другому. Результат вам не нравится. Как вы отреагируете?',
  scenarioEn:
    'You go to the hairdresser and ask for "the usual." They do something different. You don\'t like the result. What do you do?',
  options: [
    {
      text: 'Попрошу переделать — я плачу деньги за то, что хочу',
      textEn: "Ask them to redo it — I'm paying for what I want",
      scoring: { ANT: 1, NAR: 2 },
    },
    {
      text: 'Поблагодарю и уйду. Боюсь, что меня сочтут придирчивым человеком',
      textEn: 'I’ll say thank you and leave. I’m afraid they’ll think I’m too picky',
      scoring: { AVD: 2 },
    },
    {
      text: 'Мне всё равно — волосы отрастут',
      textEn: "I don't care — hair grows back",
      scoring: { SZD: 3 },
    },
    {
      text: 'Вежливо объясню, что хотел(а) другое — без скандала',
      textEn: 'Politely explain that I wanted something different — no scene',
      scoring: { OBC: 3 },
    },
  ],
}
