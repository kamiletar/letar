'use client'
import { Box, Text, VStack, Wrap } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useContexts } from './context'
import type { Move, Sheet, Trait } from './model'
import { COUNT } from './model'
import type { Room } from './room.action'
import { order, topic } from './topics'
import { Choice, Title, useCopy } from './ui'

export type Interaction = { room: Room; busy: boolean; move: (action: Move) => Promise<boolean> }
export function Interview(
  { room, move, busy, traits, suspended }: Interaction & { traits: Trait[]; suspended: boolean },
) {
  const { lang, tr, strength } = useCopy()
  const { mine, kind, code } = room.report
  const context = useContexts()[kind]
  const [chosen, setChosen] = useState(() => mine?.traits.filter((t) => traits.includes(t)) ?? [])
  const [answers, setAnswers] = useState<Sheet['answers']>(() => mine?.answers ?? Array(COUNT).fill(null))
  const [game, setGame] = useState(!!mine?.guesses)
  const [guesses, setGuesses] = useState<Sheet['answers']>(() => mine?.guesses ?? Array(COUNT).fill(null))
  const [step, setStep] = useState(-1)
  const start = useRef<HTMLDivElement>(null)
  if (suspended) { return null }
  const sequence = order(traits, kind)
  function go(i: number) {
    setStep(i)
    requestAnimationFrame(() => {
      start.current?.focus({ preventScroll: true })
      start.current?.scrollIntoView({ block: 'start' })
    })
  }
  const id = sequence[step]
  const item = step >= 0 && step < COUNT ? topic(id, lang, kind) : null
  const picked = answers.some((x) => x !== null)
  const sheet: Sheet = {
    traits: chosen,
    answers,
    guesses: game ? guesses.map((v, i) => answers[i] === null ? null : v) : null,
  }
  return (
    <VStack ref={start} tabIndex={-1} scrollMarginTop="24" align="stretch" gap="4">
      {step < 0
        ? (
          <>
            <Title>{tr('Сверьте код друг с другом', 'Check your code together')} · {code}</Title>
            <Text>
              {tr(
                'Сравните цифры в личном разговоре. Если на ваших экранах разные цифры, удалите сравнение.',
                'Contact each other directly. If your codes differ, delete this comparison.',
              )}
            </Text>
            {kind === 'work' ? <Text>{context.boundary}</Text> : (
              <>
                <Title>{tr('Что показать из профиля?', 'What would you like to share?')}</Title>
                <Text>
                  {traits.length
                    ? tr(
                      'По вашему профилю мы выбрали, о чём спросить сначала. Отметьте только те сильные стороны, которые хотите показать. Можно ничего не выбирать.',
                      'Your profile helps us choose what to ask first. Select only the strengths you want to show. It’s fine to leave all of them private.',
                    )
                    : tr(
                      'Для выделения сильных сторон пока мало данных. Можно сравнить ваши ответы на ситуации без черт профиля.',
                      'There isn’t enough evidence to highlight strengths yet. You can still compare situations without sharing traits.',
                    )}
                </Text>
                <Wrap>
                  {traits.map((t) => (
                    <Choice
                      key={t}
                      aria-pressed={chosen.includes(t)}
                      onClick={() =>
                        setChosen(
                          chosen.includes(t)
                            ? chosen.filter((c) => c !== t)
                            : [...chosen, t],
                        )}
                    >
                      {strength(t)}
                    </Choice>
                  ))}
                </Wrap>
                <Box borderTopWidth="1px" pt="4">
                  <Choice aria-pressed={game} onClick={() => setGame(!game)}>
                    {game ? '✓ ' : ''}
                    {tr('Сыграть в «Как хорошо мы знаем друг друга?»', 'Play “How well do we know each other?”')}
                  </Choice>
                  <Text mt="2">
                    {tr(
                      'Попробуйте угадать ответ другого участника. Догадки откроются, только если оба выберут игру. Никаких очков и штрафов.',
                      'Try guessing their answers. Guesses appear only if both of you play. There are no points or penalties.',
                    )}
                  </Text>
                </Box>
              </>
            )}
            <Text fontSize="sm" color="fg.muted">
              {tr(
                'До отправки выбор остаётся на этой странице. При выходе черновик пропадёт.',
                'Until you submit, choices stay on this page. Leaving discards this draft.',
              )}
            </Text>
            <Choice variant="solid" onClick={() => go(0)}>{tr('Перейти к вопросам', 'Start questions')}</Choice>
          </>
        )
        : item
        ? (
          <>
            <Text color="fg.muted">{step + 1} / {COUNT} · {item.title}</Text>
            <Title>{item.question}</Title>
            {item.answers.map((answer, i) => (
              <Choice
                key={i}
                aria-pressed={answers[id] === i}
                onClick={() => setAnswers(answers.map((v, j) => j === id ? i : v))}
              >
                {answer}
              </Choice>
            ))}
            {game && answers[id] !== null && (
              <Box bg="bg.subtle" p="4" borderRadius="xl">
                <Text fontWeight="semibold" mb="3">
                  {tr('Что, по-вашему, выберет второй участник?', 'What do you think they’ll choose?')}
                </Text>
                <Wrap>
                  {item.answers.map((answer, i) => (
                    <Choice
                      key={i}
                      aria-pressed={guesses[id] === i}
                      onClick={() => setGuesses(guesses.map((v, j) => j === id ? (v === i ? null : i) : v))}
                    >
                      {answer}
                    </Choice>
                  ))}
                </Wrap>
              </Box>
            )}
            <Wrap justify="space-between">
              <Choice onClick={() => go(step - 1)}>{tr('Назад', 'Back')}</Choice>
              <Choice
                onClick={() => {
                  setAnswers(answers.map((v, j) => j === id ? null : v))
                  go(step + 1)
                }}
              >
                {tr('Пропустить', 'Skip')}
              </Choice>
              <Choice disabled={answers[id] === null} variant="solid" onClick={() => go(step + 1)}>
                {step === COUNT - 1 ? tr('Проверить ответы', 'Preview') : tr('Дальше', 'Next')}
              </Choice>
            </Wrap>
          </>
        )
        : (
          <>
            <Title>{tr('Что увидит второй участник', 'What they will see')}</Title>
            <Text>
              {chosen.length
                ? chosen.map(strength).join(' · ')
                : tr('Черты профиля скрыты', 'Profile strengths are private')}
            </Text>
            {game && (
              <Text>
                {tr(
                  'Догадки видны при обоюдном участии по темам, где оба ответили.',
                  'Guesses are visible if you both play and answer the same topic.',
                )}
              </Text>
            )}
            {sequence.map((i, n) => {
              const t = topic(i, lang, kind)
              const value = answers[i]
              const guess = sheet.guesses?.[i]
              return (
                <Wrap key={i} borderTopWidth="1px" pt="3" justify="space-between">
                  <Box>
                    <Text fontWeight="bold">{t.title}</Text>
                    <Text>{value === null ? tr('Пропуск', 'Skipped') : t.answers[value]}</Text>
                    {typeof guess === 'number' && (
                      <Text color="fg.muted">{tr('Моя догадка', 'My guess')} · {t.answers[guess]}</Text>
                    )}
                  </Box>
                  <Choice onClick={() => go(n)}>{tr('Изменить', 'Edit')} · {n + 1}</Choice>
                </Wrap>
              )
            })}
            {kind !== 'work' && (
              <Choice onClick={() => go(-1)}>{tr('Изменить черты или игру', 'Change strengths or game')}</Choice>
            )}
            {!picked && <Text role="alert">{tr('Выберите хотя бы один ответ.', 'Choose at least one answer.')}</Text>}
            <Text>
              {tr(
                'Выбор сохранится на сервере. После двух согласий вы увидите ответы друг друга, только по темам, на которые ответили оба. Можно отозвать доступ, но чужие копии останутся.',
                'Your choices will be stored on the server. After both consent you’ll see each other’s answers, only on topics you both answered. You can withdraw access, but copies others saved will remain.',
              )}
            </Text>
            <Confirm code={code} disabled={!picked || busy} submit={() => move({ type: 'share', sheet })} />
          </>
        )}
    </VStack>
  )
}

// Подтверждение не переживает уход с предпросмотра или разрыв связи.
function Confirm({ code, disabled, submit }: { code: string; disabled: boolean; submit: () => void }) {
  const { tr } = useCopy()
  const [verified, setVerified] = useState(false)
  return (
    <>
      <label>
        <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />{' '}
        {tr('Мы сверили код', 'We checked our code')} {code}. {tr(
          'Я согласен поделиться выбранным с этим человеком.',
          'I agree to share these choices with this person.',
        )}
      </label>
      <Choice
        variant="solid"
        disabled={!verified || disabled}
        onClick={submit}
      >
        {tr('Подтвердить обмен', 'Confirm sharing')}
      </Choice>
    </>
  )
}
