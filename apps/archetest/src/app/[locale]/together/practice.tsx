'use client'
import { Box, Text, Textarea, VStack, Wrap } from '@chakra-ui/react'
import { useState } from 'react'
import { everydayPlan } from './everyday'
import { contactAgreement } from './guidance'
import { CONTACT_PLAN } from './model'
import type { Interaction } from './room.action'
import { reading } from './topics'
import { Choice, Title, useCopy } from './ui'

export function Practice({ room, index, busy, move }: Interaction & { index: number }) {
  const { tr, lang, date } = useCopy()
  const { kind, plan, agreed, partnerAgreed, review, partnerReview } = room.report
  const active = plan?.index ?? index
  function title(id: number) {
    return id === CONTACT_PLAN
      ? tr('После паузы', 'After a pause')
      : reading(room.report.mine!, room.report.other!, id, lang, kind).title
  }
  const { mine, other, friend } = room.report
  function suggested(id: number) {
    if (id === CONTACT_PLAN) {
      return mine?.contact && other?.contact ? contactAgreement(mine.contact, other.contact, lang) : ''
    }
    const fallback = reading(mine!, other!, id, lang, kind).plan
    if (friend !== 'live' || (kind !== 'home' && kind !== 'couple') || (plan && !plan.version)) { return fallback }
    return everydayPlan(id, mine!.answers[id], other!.answers[id], lang) ?? fallback
  }
  const original = plan?.text || suggested(active)
  // Черновик относится к выбранной теме, даже если собеседник уже предложил другую.
  const [draft, setDraft] = useState<{ index: number; text: string; revision: number }>()
  const changed = draft && draft.revision !== room.revision
  async function propose() {
    if (!draft || busy) { return }
    const text = draft.text.trim()
    if (!text) { return }
    const initial = suggested(draft.index)
    if (
      await move({
        type: 'propose',
        index: draft.index,
        text: text === initial && (!plan || plan.version === 2 || friend !== 'live') ? '' : text,
      })
    ) {
      setDraft(undefined)
    }
  }
  const values = {
    noOccasion: tr('Не было случая', 'No occasion'),
    notTried: tr('Не пробовали', 'Did not try'),
    helped: tr('Мне помогло', 'It helped'),
    change: tr('Хочу изменить', 'I’d change it'),
    stop: tr('Хочу закончить', 'I’d like to stop'),
  }
  const end = plan?.until
  return (
    <VStack
      id="practice"
      scrollMarginTop="24"
      align="stretch"
      data-horizon="chapter"
      className="hz-panel"
      gap="4"
    >
      <Text fontWeight="semibold">{title(active)}</Text>
      {plan && active !== index && (
        <Text>
          {tr(
            'Сейчас у вас есть договорённость по другой теме. Можно оставить её или завершить и выбрать новую.',
            'You have an agreement on another topic. Keep it or end it to choose a new one.',
          )}
        </Text>
      )}
      {!room.canStart && !plan && (
        <Text>{tr('Для практики осталось меньше недели.', 'There is less than a week left to practise.')}</Text>
      )}
      <Title>{tr('Одна договорённость на неделю', 'One agreement for a week')}</Title>
      {draft && <Text>{tr('Черновик', 'Draft')} · {title(draft.index)}</Text>}
      {draft
        ? (
          <>
            {kind === 'work' && (
              <Text>
                {tr(
                  'Оставьте за рамками договорённости имена, данные клиентов и закрытые детали проекта.',
                  'Keep names, client data and confidential project details out of your agreement.',
                )}
              </Text>
            )}
            {changed && (
              <Box role="status" borderInlineStartWidth="3px" ps="3">
                <Text fontWeight="semibold">
                  {end
                    ? tr('Вы оба приняли эту версию', 'You both agreed to this version')
                    : plan
                    ? tr('Сейчас на обсуждении', 'Current suggestion')
                    : tr('Договорённость снята', 'Agreement removed')}
                </Text>
                {plan && <Text whiteSpace="pre-wrap">{original}</Text>}
                <Text mt="2">
                  {tr(
                    'Ваш черновик ниже. Его никто не видит, пока вы не предложите его.',
                    'Your draft below stays private until you suggest it.',
                  )}
                </Text>
              </Box>
            )}
            <Textarea
              className="hz-field"
              autoFocus
              aria-label={tr('Наш вариант', 'Our version')}
              rows={5}
              disabled={busy}
              value={draft.text}
              maxLength={400}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            />
            <Text>
              {tr(
                'Оба увидят текст на языке автора. Не указывайте чужие данные. После правки потребуется два новых согласия.',
                'You’ll both see the original wording. Leave out personal details. Both of you must agree again after an edit.',
              )}
            </Text>
            <Wrap>
              <Choice
                disabled={!draft.text.trim() || busy || !room.canStart}
                onClick={propose}
              >
                {tr('Предложить этот вариант', 'Suggest this version')}
              </Choice>
              <Choice
                disabled={busy}
                onClick={() => setDraft(undefined)}
              >
                {tr('Отмена', 'Cancel')}
              </Choice>
            </Wrap>
          </>
        )
        : (
          <>
            <Text whiteSpace="pre-wrap" fontSize="lg">{original}</Text>
            {!plan && (
              <Box>
                <Text mb="3">
                  {tr(
                    'Предложение увидят оба. Неделя начнётся после двух подтверждений.',
                    'Both of you will see the suggestion. The week starts once you both agree.',
                  )}
                </Text>
                <Choice
                  variant="solid"
                  disabled={busy || !room.canStart}
                  onClick={() => move({ type: 'propose', index, text: '' })}
                >
                  {tr('Предложить на неделю', 'Suggest for a week')}
                </Choice>
              </Box>
            )}
            {plan && !end && (
              <>
                <Text>
                  {agreed
                    ? tr('Вы согласились. Ждём второго подтверждения.', 'You agreed. Waiting for the other person.')
                    : partnerAgreed
                    ? tr(
                      'Второй участник согласился. Как вам этот вариант?',
                      'They agreed. Does this work for you?',
                    )
                    : tr('Каждый подтверждает за себя.', 'Each of you confirms separately.')}
                </Text>
                {!agreed && (
                  <Choice
                    variant="solid"
                    disabled={busy || !room.canStart}
                    onClick={() => move({ type: 'accept' })}
                  >
                    {tr('Мне подходит', 'Works for me')}
                  </Choice>
                )}
                {!room.canStart && (
                  <Text>
                    {tr(
                      'До закрытия осталось меньше недели. Начните новое сравнение для практики.',
                      'Less than a week remains. Start another comparison to try a practice.',
                    )}
                  </Text>
                )}
              </>
            )}
            {end && (
              <>
                <Text>{tr('Обсудите, что получилось', 'Check in together on')} · {date(end)}</Text>
                {room.canReview && !review && (
                  <>
                    <Text>
                      {tr(
                        'Что стало легче? Что вы хотели бы повторить? Ваши отклики откроются после обоих ответов.',
                        'What felt easier? What would you repeat? Feedback appears once both of you respond.',
                      )}
                    </Text>
                    <Wrap>
                      {(['helped', 'change', 'stop', 'noOccasion', 'notTried'] as const).map((value) => (
                        <Choice
                          key={value}
                          disabled={busy}
                          onClick={() => move({ type: 'review', value })}
                        >
                          {values[value]}
                        </Choice>
                      ))}
                    </Wrap>
                  </>
                )}
                {review && (
                  <Text>
                    {tr('Вы', 'You')} · {values[review]}
                    <br />
                    {tr('Второй участник', 'The other person')} ·{' '}
                    {partnerReview ? values[partnerReview] : tr('Ждём отклика', 'Waiting for feedback')}
                  </Text>
                )}
                {review && partnerReview && (
                  <Text>
                    {[review, partnerReview].includes('stop')
                      ? tr(
                        'На этом можно остановиться. Объяснять решение необязательно.',
                        'You can stop here. No explanation needed.',
                      )
                      : [review, partnerReview].some((value) => value === 'noOccasion' || value === 'notTried')
                      ? tr(
                        'Пока рано оценивать. Выберите конкретный момент или остановитесь.',
                        'Too soon to tell. Pick a specific moment or stop here.',
                      )
                      : [review, partnerReview].includes('change')
                      ? tr(
                        'Что оставить, а что изменить, чтобы стало удобнее обоим? Предложите новую версию.',
                        'What could you keep or change so it works for both of you? Suggest a new version.',
                      )
                      : tr(
                        'Это подошло вам обоим. Поблагодарите друг друга за конкретный поступок.',
                        'This worked for both of you. Name one thing you appreciated about each other.',
                      )}
                  </Text>
                )}
              </>
            )}
            <Wrap>
              <Choice
                disabled={busy || !room.canStart}
                onClick={() => setDraft({ index: active, text: original, revision: room.revision })}
              >
                {tr('Сформулировать по-своему', 'Use our own words')}
              </Choice>
              {plan && (
                <Choice disabled={busy} onClick={() => move({ type: 'stop' })}>
                  {tr('Завершить и убрать договорённость', 'End and remove agreement')}
                </Choice>
              )}
            </Wrap>
          </>
        )}
    </VStack>
  )
}
