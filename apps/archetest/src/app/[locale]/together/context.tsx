'use client'

import { Box, Text, Wrap } from '@chakra-ui/react'
import { LuBriefcaseBusiness, LuHeart, LuHouse, LuMessagesSquare, LuTreeDeciduous } from 'react-icons/lu'
import { examples } from './agreements'
import type { Kind } from './model'
import { topic } from './topics'
import { Choice, useCopy } from './ui'

const icons = {
  couple: LuHeart,
  home: LuHouse,
  friends: LuMessagesSquare,
  family: LuTreeDeciduous,
  work: LuBriefcaseBusiness,
}
const sample = {
  couple: 4,
  home: 0,
  friends: examples.friends.index,
  family: examples.family.index,
  work: examples.work.index,
}

export function useContexts() {
  const { tr } = useCopy()
  const personal = tr(
    'Ситуации можно уточнить прямо в отчёте.',
    'You can add everyday preferences right in the report.',
  )
  return {
    couple: {
      label: tr('В паре', 'Partners'),
      summary: tr(
        'Сравните, как вы проявляете заботу и что помогает восстановить контакт после ссоры.',
        'Compare how you show care and reconnect after a disagreement.',
      ),
      boundary: personal,
    },
    home: {
      label: tr('Общий дом', 'Housemates'),
      summary: tr(
        'Обсудите домашние дела, гостей и время для себя. Решите, что можно поделить иначе.',
        'Talk about chores, guests and time alone. Find one thing to divide differently.',
      ),
      boundary: personal,
    },
    friends: {
      label: tr('Друзья', 'Friends'),
      summary: tr(
        'Узнайте, как возобновить общение после паузы, выбирать встречи по карману и беречь доверие.',
        'Find ways to reconnect, plan affordable outings and protect each other’s trust.',
      ),
      boundary: tr(
        'Можно пропустить любой вопрос. Переписку и личные истории пересказывать не нужно.',
        'Skip any question. There’s no need to share messages or private stories.',
      ),
    },
    family: {
      label: tr('Семья', 'Family'),
      summary: tr(
        'Обсудите вдвоём, как часто созваниваться, предлагать помощь и оставлять друг другу право решать.',
        'Decide how often to call, how to offer help and how to respect each other’s choices.',
      ),
      boundary: tr(
        'Отвечайте за себя. Здесь участвуют двое, обсуждать других родственников не нужно.',
        'Speak for yourself. This is for two people and doesn’t require discussing other relatives.',
      ),
    },
    work: {
      label: tr('Коллеги', 'Colleagues'),
      summary: tr(
        'Согласуйте, как ставить задачи, обсуждать черновики и отличать срочные запросы от тех, что могут подождать.',
        'Agree on how to start tasks, review drafts and distinguish urgent requests from those that can wait.',
      ),
      boundary: tr(
        'Здесь видны только рабочие предпочтения, которыми вы оба решили поделиться. Черты профиля и игра отключены. Участие добровольное, оценки сотрудников нет.',
        'Only work preferences you both choose to share are compared. Profile strengths and guessing are off. Participation is optional. No one is rated.',
      ),
    },
  } satisfies Record<Kind, { label: string; summary: string; boundary: string }>
}
export function ContextPreview({ kind }: { kind: Kind }) {
  const { lang, tr } = useCopy()
  const context = useContexts()[kind]
  return (
    <Box aria-live="polite" bg="teal.subtle" color="teal.fg" p={{ base: 4, md: 6 }} borderRadius="2xl">
      <Text fontWeight="medium">{context.summary}</Text>
      <Text fontSize="sm" mt="4">{tr('Один из вопросов', 'Sample question')}</Text>
      <Text fontSize={{ base: 'xl', md: '2xl' }} fontFamily="Georgia, serif" lineHeight="short" mt="1">
        {topic(sample[kind], lang, kind).question}
      </Text>
      <Text mt="4" fontSize="sm">{context.boundary}</Text>
    </Box>
  )
}
export function ContextPicker({ kind, choose }: { kind: Kind; choose: (value: Kind) => void }) {
  const contexts = useContexts()
  const { tr } = useCopy()
  return (
    <>
      <Wrap role="group" aria-label={tr('Ваши отношения', 'Your relationship')}>
        {(Object.keys(contexts) as Kind[]).map((k) => {
          const Icon = icons[k]
          return (
            <Choice
              key={k}
              gap="1"
              px={{ base: '3', md: '5' }}
              aria-pressed={kind === k}
              onClick={() => choose(k)}
            >
              <Icon aria-hidden />
              {contexts[k].label}
            </Choice>
          )
        })}
      </Wrap>
      {kind === 'work' ? <ContextPreview kind={kind} /> : <Text>{contexts[kind].summary}</Text>}
    </>
  )
}
