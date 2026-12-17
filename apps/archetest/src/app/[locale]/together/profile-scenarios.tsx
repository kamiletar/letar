'use client'

import { Box, Text, VStack, Wrap } from '@chakra-ui/react'
import { useState } from 'react'
import { useContexts } from './context'
import { pairReading, replyFor, stepFor } from './guidance'
import type { Kind, Trait } from './model'
import { Duo } from './overview'
import { Choice, Title, useCopy } from './ui'

const scenarios = ['friends', 'work', 'family', 'couple', 'home'] as const
const prompts = {
  friends: ['Кто напишет первым, если оба давно молчат?', 'Who would reach out if you hadn’t spoken in a while?'],
  work: [
    'Договоритесь, кто покажет первый черновик и когда дать обратную связь.',
    'Agree who shares the first draft and when to give feedback.',
  ],
  family: [
    'Как каждый хотел бы получать помощь, когда её трудно попросить?',
    'How would each of you like help when it’s hard to ask?',
  ],
  couple: [
    'Как каждый даст знать, что ему нужна пауза перед разговором?',
    'How would each of you signal that you need a pause before talking?',
  ],
  home: [
    'Выберите одну общую обязанность и договоритесь, кто доведёт её до конца.',
    'Pick one shared chore and agree who will see it through.',
  ],
} satisfies Record<Kind, [string, string]>
const ways = {
  friends: [
    ['«Давно не общались. Хочешь созвониться на выходных?»', '“It’s been a while. Want to catch up this weekend?”'],
    ['«Да, мне удобно в воскресенье» или предложите другую дату.', '“Sunday works for me,” or suggest another day.'],
  ],
  work: [
    [
      '«До четверга покажу черновик. Проверь, пожалуйста, ход мысли».',
      '“I’ll share a draft by Thursday. Could you check the reasoning?”',
    ],
    ['Назовите одно место, которое стоит уточнить, и объясните почему.', 'Name one part to clarify and explain why.'],
  ],
  family: [
    [
      '«Могу помочь с одним делом. Что тебе сейчас пригодится?»',
      '“I can help with one thing. What would make a difference today?”',
    ],
    [
      'Назовите конкретное дело или скажите, когда лучше вернуться к предложению.',
      'Name a specific task or say when it would help to ask again.',
    ],
  ],
  couple: [
    [
      '«Мне нужна пауза. В восемь я напишу, когда смогу поговорить».',
      '“I need a break. At eight I’ll text you when I can talk.”',
    ],
    [
      '«Договорились. Если сообщения не будет, я один раз спрошу, как ты».',
      '“Okay. If I don’t hear from you, I’ll check in once.”',
    ],
  ],
  home: [
    [
      '«На этой неделе я возьму продукты. Напиши, чего не хватает».',
      '“I’ll handle groceries this week. Send me what we’re missing.”',
    ],
    [
      'Подтвердите, какую задачу вы берёте целиком, и предложите день для сверки.',
      'Confirm which task you’ll own and suggest a day to check in.',
    ],
  ],
} satisfies Record<Kind, [[string, string], [string, string]]>

export function ProfileScenarios({ first, second, host, name }: {
  first?: Trait
  second?: Trait
  host: boolean
  name: string
}) {
  const { lang, tr } = useCopy()
  const contexts = useContexts()
  const [selected, choose] = useState<Kind>()
  const reading = first && second ? pairReading(first, second, lang) : null
  return (
    <VStack bg="bg.subtle" borderRadius="xl" align="stretch" gap="3" p={{ base: 4, md: 5 }}>
      <Title>{tr('А что, если…', 'What if…')}</Title>
      <Text>
        {tr(
          'Примерьте другой сценарий на те же профили. Выбор видите только вы.',
          'Explore a different scenario with the same profiles. Only you see your selection.',
        )}
      </Text>
      <Wrap role="group" aria-label={tr('Сценарий сравнения', 'Comparison scenario')}>
        {scenarios.map((scenario) => (
          <Choice
            key={scenario}
            aria-pressed={selected === scenario}
            onClick={() => choose(scenario)}
          >
            {contexts[scenario].label}
          </Choice>
        ))}
      </Wrap>
      {selected && (
        <Box aria-live="polite">
          <Text fontWeight="semibold" mb="2">{tr(...prompts[selected])}</Text>
          {reading && first && second && (
            <VStack align="stretch" gap="3" mb="3">
              <Text>
                <strong>{tr('Что помогает. ', 'Strength. ')}</strong>
                {reading.plus}
              </Text>
              <Text>
                <strong>{tr('Где сложнее. ', 'Possible friction. ')}</strong>
                {reading.risk}
              </Text>
              <details>
                <summary>{tr('Что учесть по вашим чертам', 'Suggestions based on your traits')}</summary>
                <Duo
                  host={host}
                  name={name}
                  first={first === second && !host ? replyFor(first, lang) : stepFor(first, lang)}
                  second={first === second && host ? replyFor(second, lang) : stepFor(second, lang)}
                />
              </details>
            </VStack>
          )}
          <Duo
            host={host}
            name={name}
            first={tr(...ways[selected][host ? 0 : 1])}
            second={tr(...ways[selected][host ? 1 : 0])}
          />
        </Box>
      )}
    </VStack>
  )
}
