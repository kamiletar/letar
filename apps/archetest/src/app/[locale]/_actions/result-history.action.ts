'use server'

import type { Locale } from '@/i18n/routing'
import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { getLocale } from 'next-intl/server'
import { randomUUID } from 'node:crypto'
import { z } from 'zod/v4'
import { ALL_SCALE_CODES, PERSONALITY_TYPES } from '../_data/personality-types'
import { buildMeasurementForm, scoreMeasurement } from '../_lib/scale-measurement'

const scaleSchema = z.enum(ALL_SCALE_CODES)
const submissionSchema = z.object({
  id: z.uuid(),
  scale: scaleSchema,
  locale: z.enum(['ru', 'en']),
  series: z.string().regex(/^[a-f0-9]{64}$/),
  answers: z.record(z.string().max(64), z.number().int().min(0).max(3)),
})
const measurementSelect = { id: true, scale: true, locale: true, series: true, score: true, createdAt: true } as const

function readBank() {
  return getEnhancedPrisma().quizQuestion.findMany({
    where: { active: true },
    select: { id: true, sortOrder: true, scenario: true, scenarioEn: true, options: true },
  })
}

export async function getResultHistoryAction() {
  const session = await getSession()
  if (!session?.user?.id) {
    return null
  }
  const userId = session.user.id
  const db = getEnhancedPrisma(await getDbUser(session))
  const [portions, measurements, bank, locale, user] = await Promise.all([
    db.quizSession.findMany({
      where: { userId, completedAt: { not: null } },
      select: { id: true, answeredCount: true, completedAt: true },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
    }),
    db.scaleMeasurement.findMany({
      where: { userId },
      select: measurementSelect,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    readBank(),
    getLocale(),
    db.user.findUnique({ where: { id: userId }, select: { disclaimerAccepted: true } }),
  ])
  const language: Locale = locale === 'en' ? 'en' : 'ru'
  const scales = PERSONALITY_TYPES.flatMap((type) => {
    const series = buildMeasurementForm(bank, type.code, language)?.series ?? null
    return series || measurements.some((row) => row.scale === type.code)
      ? [{ code: type.code, label: language === 'ru' ? type.label : type.labelEn, series }]
      : []
  })
  return { portions, measurements, scales, disclaimerAccepted: user?.disclaimerAccepted ?? false }
}

export async function beginScaleMeasurementAction(scale: string) {
  const parsed = scaleSchema.safeParse(scale)
  if (!parsed.success || !(await getSession())?.user?.id) {
    return null
  }
  const [bank, locale] = await Promise.all([readBank(), getLocale()])
  const language: Locale = locale === 'en' ? 'en' : 'ru'
  const form = buildMeasurementForm(bank, parsed.data, language)
  return form && {
    id: randomUUID(),
    scale: parsed.data,
    locale: language,
    series: form.series,
    questions: form.questions.map(({ id, scenario, texts }) => ({ id, scenario, texts })),
  }
}

export async function saveScaleMeasurementAction(input: z.input<typeof submissionSchema>) {
  const parsed = submissionSchema.safeParse(input)
  const session = await getSession()
  if (!session?.user?.id || !parsed.success) {
    return { error: 'failed' } as const
  }
  const { id, scale, locale, series, answers } = parsed.data
  const userId = session.user.id
  const db = getEnhancedPrisma(await getDbUser(session))
  const user = await db.user.findUnique({ where: { id: userId }, select: { disclaimerAccepted: true } })
  if (!user?.disclaimerAccepted) {
    return { error: 'failed' } as const
  }
  const findSaved = () =>
    db.scaleMeasurement.findFirst({
      where: { userId, id, scale, series, locale },
      select: measurementSelect,
    })
  const existing = await findSaved()
  if (existing) {
    return { measurement: existing }
  }
  const form = buildMeasurementForm(await readBank(), scale, locale)
  if (!form || form.series !== series) {
    return { error: 'changed' } as const
  }
  const score = scoreMeasurement(form, scale, answers)
  if (score === null) {
    return { error: 'incomplete' } as const
  }
  try {
    const measurement = await db.scaleMeasurement.create({
      data: { id, scale, locale, series, userId, score, answeredCount: form.questions.length },
      select: measurementSelect,
    })
    return { measurement }
  } catch {
    const measurement = await findSaved()
    return measurement ? { measurement } : { error: 'failed' } as const
  }
}
