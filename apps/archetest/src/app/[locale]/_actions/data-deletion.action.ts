'use server'

import { getDbUser, getSession } from '@/lib/auth'
import { getEnhancedPrisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'

/**
 * Право на удаление данных (152-ФЗ ст. 14–17, этап 5.6.3).
 * Удаляет сессии квиза и повторные замеры пользователя. Ответы и пропуски
 * удаляются каскадом. Политика ZenStack `@@allow('delete', userId==auth().id)`
 * не даст затронуть чужие данные — deleteMany фильтруется по владельцу.
 */
export async function deleteMyQuizDataAction(): Promise<{ deleted?: number; error?: string }> {
  const session = await getSession()
  if (!session?.user?.id) {
    return { error: 'unauthorized' }
  }

  const db = getEnhancedPrisma(await getDbUser(session))

  try {
    const deleted = await db.$transaction(async (tx) => {
      const where = { userId: session.user.id }
      const sessions = await tx.quizSession.deleteMany({ where })
      const measurements = await tx.scaleMeasurement.deleteMany({ where })
      return sessions.count + measurements.count
    })
    revalidatePath('/')
    revalidatePath('/settings')
    revalidatePath('/[locale]/history', 'page')
    return { deleted }
  } catch {
    return { error: 'delete_failed' }
  }
}
