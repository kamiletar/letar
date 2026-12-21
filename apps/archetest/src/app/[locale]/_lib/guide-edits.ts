import type { GuideChapter } from './guide-book'
import { guestGuideKey } from './guide-edits-guest'
import type { GuideAuthorWords } from './guide-profile'
import { GUIDE_TOPICS, type GuideTopic } from './guide-topics'
import type { InstructionScope } from './instruction-store'

export type GuideAudience = GuideAuthorWords['audience']
export type GuideScope = Omit<InstructionScope, 'audience'> & { audience: GuideAudience }
export const GUIDE_TEXT_LIMIT = 2000
export const guideTopicIds = Object.keys(GUIDE_TOPICS) as GuideTopic[]
export interface GuideChanges {
  text: Partial<Record<GuideTopic, string>>
  hidden: GuideTopic[]
}
export interface GuideSnapshotChapter {
  topic: GuideTopic
  lines: string[]
}
export interface GuideRevisionData {
  changes: GuideChanges
  snapshot: GuideSnapshotChapter[]
}
export interface GuideVersion extends GuideRevisionData {
  id: string
  createdAt: number
}

export function allowedGuideTopic(topic: string, audience: GuideAudience): topic is GuideTopic {
  return Object.hasOwn(GUIDE_TOPICS, topic)
    && (audience === 'self' || (topic !== 'period' && topic !== 'relationship'))
}

export function readGuestGuide(scope: GuideScope): GuideChanges {
  const changes: GuideChanges = { text: {}, hidden: [] }
  try {
    const value = JSON.parse(sessionStorage.getItem(guestGuideKey(scope)) ?? 'null')
    if (value && typeof value.text === 'object' && value.text && Array.isArray(value.hidden)) {
      for (const [key, text] of Object.entries(value.text)) {
        if (
          allowedGuideTopic(key, scope.audience) && typeof text === 'string' && text.length <= GUIDE_TEXT_LIMIT
          && text.trim()
        ) { changes.text[key] = text }
      }
      changes.hidden = guideTopicIds.filter((key) =>
        allowedGuideTopic(key, scope.audience) && value.hidden.includes(key)
      )
    }
  } catch { /* Неполную запись не переносим в инструкцию. */ }
  return changes
}

/** Снимок содержит только прочитанный текст выбранной редакции. Авторский абзац заменяет предложенный. */
export function guideSnapshot(
  chapters: readonly GuideChapter[],
  audience: GuideAudience,
  hidden: readonly string[],
): GuideSnapshotChapter[] {
  return chapters.flatMap((chapter) => {
    if (!allowedGuideTopic(chapter.id, audience) || hidden.includes(chapter.id)) { return [] }
    const { title, authorText, observation, strength, risk, action, request, reply } = chapter
    const lines = authorText ? [title, authorText] : [title, observation, strength, risk, action, request, reply]
    return [{ topic: chapter.id, lines: lines.filter((line) => line.trim()) }]
  })
}
