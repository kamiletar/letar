import type { Locale } from '@/i18n/routing'
import type { Kind } from '../together/model'
import type { GuideRevisionData, GuideScope, GuideVersion } from './guide-edits'
import type { Audience, Decisions } from './instruction-edits'

export interface InstructionScope {
  locale: Locale
  audience: Audience
  source: 'session' | 'cumulative'
}

export interface InstructionVersion {
  id: string
  createdAt: number
  /** Версии банка и скоринга, затем отпечаток доступных оснований. */
  signature: string
  decisions: Decisions
}

export interface InstructionPublicationView {
  id: string
  lines: string[]
}

export interface InstructionOutgoing extends InstructionPublicationView {
  revisionId: string
}

export interface InstructionContact {
  roomId: string
  code: string
  version: number
  legacy?: boolean
  name: string
  outgoing: InstructionOutgoing | null
}

export interface InstructionPlan {
  mine: boolean
  theirs: boolean
}

export type InstructionRequest =
  & { viewer: string }
  & (
    | ({ op: 'list' } & InstructionScope)
    | ({ op: 'guideList' } & GuideScope)
    | ({ op: 'guideSave'; expectedId: string | null; data: GuideRevisionData } & GuideScope)
    | ({ op: 'save'; expectedId: string | null; decisions: Decisions; signature: string } & InstructionScope)
    | ({ op: 'delete'; expectedId: string } & InstructionScope)
    | { op: 'publish'; roomId: string; revisionId: string; expectedId: string | null; version: number }
    | { op: 'revoke'; roomId: string; expectedId: string }
    | { op: 'read'; roomId: string; kind?: Kind }
    | {
      op: 'agree'
      roomId: string
      kind: Kind
      outgoingId: string | null
      publicationId: string | null
      agree: boolean
    }
  )

type Failure = 'login' | 'changedAccount' | 'unavailable' | 'conflict'

export type InstructionResponse =
  | { status: 'guideList'; versions: GuideVersion[]; contacts: InstructionContact[] }
  | { status: 'guideSaved'; version: GuideVersion }
  | { status: 'list'; revisions: InstructionVersion[]; contacts: InstructionContact[] }
  | { status: 'saved'; revision: InstructionVersion }
  | { status: 'deleted' }
  | { status: 'published'; outgoing: InstructionOutgoing }
  | { status: 'revoked' }
  | {
    status: 'read'
    publication: InstructionPublicationView | null
    outgoing: InstructionPublicationView | null
    plan?: InstructionPlan
  }
  | { status: 'agreed'; plan: InstructionPlan }
  | { status: Failure; success: false; error: Failure }
