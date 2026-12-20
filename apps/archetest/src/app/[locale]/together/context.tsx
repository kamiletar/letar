'use client'

import { Box, Text, Wrap } from '@chakra-ui/react'
import { LuBriefcaseBusiness, LuHeart, LuHouse, LuMessagesSquare, LuTreeDeciduous } from 'react-icons/lu'
import type { Kind } from './model'
import { Choice, useCopy } from './ui'

const icons = {
  couple: LuHeart,
  home: LuHouse,
  friends: LuMessagesSquare,
  family: LuTreeDeciduous,
  work: LuBriefcaseBusiness,
}

export function useContexts() {
  const { tr } = useCopy()
  return {
    couple: {
      label: tr('В паре', 'Partners'),
      summary: tr('Близость, личное пространство и примирение', 'Intimacy, space and reconnecting'),
    },
    friends: {
      label: tr('Друзья', 'Friends'),
      summary: tr('Инициатива, взаимная поддержка и доверие', 'Reaching out, support and trust'),
    },
    work: {
      label: tr('Коллеги', 'Colleagues'),
      summary: tr('Обратная связь, задачи и ответственность', 'Feedback, priorities and ownership'),
    },
    family: {
      label: tr('Семья', 'Family'),
      summary: tr('Забота, границы и самостоятельность', 'Care, boundaries and autonomy'),
    },
    home: {
      label: tr('Общий дом', 'Housemates'),
      summary: tr('Распределение дел, порядок и расходы', 'Chores, routines and spending'),
    },
  } satisfies Record<Kind, { label: string; summary: string }>
}
export function ContextPicker(
  { kind, choose, preview = false }: { kind: Kind; choose: (value: Kind) => void; preview?: boolean },
) {
  const contexts = useContexts()
  const { tr } = useCopy()
  return (
    <Box>
      <Wrap
        role="group"
        aria-label={preview
          ? tr('Сценарий сравнения', 'Comparison scenario')
          : tr('Ваши отношения', 'Your relationship')}
        gap="2"
      >
        {(Object.keys(contexts) as Kind[]).map((k) => {
          const Icon = icons[k]
          return (
            <Choice key={k} gap="1.5" fontSize="sm" px="3.5" aria-pressed={kind === k} onClick={() => choose(k)}>
              <Icon aria-hidden />
              {contexts[k].label}
            </Choice>
          )
        })}
      </Wrap>
      <Text mt="3" color="fg.muted" fontSize="sm" aria-live="polite">
        {contexts[kind].summary}
        {preview && tr(' · Выбор виден только вам', ' · Only you see this choice')}
      </Text>
    </Box>
  )
}
