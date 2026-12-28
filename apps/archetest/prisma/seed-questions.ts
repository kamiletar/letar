/**
 * Seed-скрипт: загрузка вопросов квиза из JSON-дампа (ZenStack v3 ORM).
 *
 * Запуск:
 *   npx tsx --env-file=.env.local apps/archetest/prisma/seed-questions.ts          # инициализация пустой базы
 *   npx tsx --env-file=.env.local apps/archetest/prisma/seed-questions.ts --fresh  # полная пересборка
 *   npx tsx --env-file=.env.local apps/archetest/prisma/seed-questions.ts --sync-texts [--dry-run]
 *   nx db:seed archetest -- --upgrade-bank-v4 [--dry-run]
 *   nx db:seed archetest -- --rollback-bank-v4 [--dry-run]
 *   nx db:seed archetest -- --upgrade-bank-v5 [--dry-run]
 *   nx db:seed archetest -- --rollback-bank-v5 [--dry-run]
 * Или через Nx target: nx db:seed archetest [-- --sync-texts]
 *
 * Режимы:
 * - **по умолчанию**: инициализация пустой базы и проверка актуальной. Для обновления
 *   заполненной базы нужен явный режим с проверкой исходной редакции.
 * - **--fresh**: удаляет все вопросы и перезаливает дамп целиком. ⚠️ ТОЛЬКО для пустой
 *   или пересобираемой базы: QuizAnswer.questionId → ON DELETE SET NULL (обнулит связи
 *   ответов), QuizSkippedQuestion.questionId → ON DELETE RESTRICT (delete упадёт при
 *   наличии пропусков). На проде с данными пользователей НЕ использовать.
 * - **--sync-texts**: обновляет у существующих вопросов только формулировки (`scenario`,
 *   `scenarioEn`, тексты вариантов) из дампа — EN-перевод, вердикты ревьюера «Править».
 *   Если у вопроса в дампе изменились баллы, число или порядок вариантов, не пишет НИЧЕГО
 *   и завершается с ошибкой (баллы — решение с бампом QUESTION_BANK_VERSION, см.
 *   scripts/sync-texts-lib.ts). `--dry-run` — только отчёт. Безопасен для прода: id и связи
 *   ответов не меняются.
 * - **--upgrade-bank-v4/v5 и --rollback-bank-v4/v5**: проверяют снимок банка и меняют редакции
 *   атомарно. При откате новые строки архивируются, ссылки на обе редакции сохраняются.
 */
import { parsePostgresUrl } from '@letar/pg-url'
import { ZenStackClient } from '@zenstackhq/orm'
import { PostgresDialect } from 'kysely'
import { Pool } from 'pg'
import { applyBankV4 } from '../scripts/bank-v4-upgrade'
import { applyBankV5 } from '../scripts/bank-v5-upgrade'
import { planTextSync } from '../scripts/sync-texts-lib'
import { QUESTION_BANK_VERSION } from '../src/app/[locale]/_data/question-bank-version'
import { schema } from '../src/generated/schema'
import questionsRaw from './questions-dump.json'

interface QuestionDump {
  id: string
  scenario: string
  scenarioEn: string
  options: string
  active: boolean
  sortOrder: number
  createdAt: string
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL не задан')
}

const db = new ZenStackClient(schema, {
  dialect: new PostgresDialect({
    pool: new Pool(parsePostgresUrl(process.env.DATABASE_URL)),
  }) as never,
})

async function syncTexts(questions: QuestionDump[], dryRun: boolean) {
  const dbRows = await db.quizQuestion.findMany({
    select: { id: true, scenario: true, scenarioEn: true, options: true },
  })
  const plan = planTextSync(dbRows, questions)

  console.log(
    `[--sync-texts] в дампе ${questions.length}: к обновлению ${plan.updates.length}, `
      + `без изменений ${plan.unchanged}, отказов ${plan.rejects.length}, нет в БД ${plan.missingInDb.length}`,
  )
  if (plan.missingInDb.length > 0) {
    console.log(`  нет в БД (сверьте исходную редакцию банка): ${plan.missingInDb.length}`)
  }
  if (plan.rejects.length > 0) {
    for (const reject of plan.rejects.slice(0, 20)) {
      console.error(`  ⛔ ${reject.id}: ${reject.reason}`)
    }
    throw new Error(`Синхронизация отменена целиком: ${plan.rejects.length} вопрос(ов) меняют не только тексты`)
  }
  if (dryRun || plan.updates.length === 0) {
    console.log(dryRun ? '[--dry-run] В БД ничего не записано.' : 'Тексты в БД актуальны.')
    return
  }

  await db.$transaction(async (tx) => {
    for (const update of plan.updates) {
      await tx.quizQuestion.update({ where: { id: update.id }, data: update.data })
    }
  })
  console.log(`Готово! Обновлены тексты ${plan.updates.length} вопросов (баллы не тронуты).`)
}

async function main() {
  const fresh = process.argv.includes('--fresh')
  const questions = questionsRaw as QuestionDump[]
  const dryRun = process.argv.includes('--dry-run')
  const upgrade = process.argv.includes('--upgrade-bank-v4')
  const rollback = process.argv.includes('--rollback-bank-v4')
  const upgradeV5 = process.argv.includes('--upgrade-bank-v5')
  const rollbackV5 = process.argv.includes('--rollback-bank-v5')
  const sync = process.argv.includes('--sync-texts')

  if ([fresh, sync, upgrade, rollback, upgradeV5, rollbackV5].filter(Boolean).length > 1) {
    throw new Error('Выберите только один режим загрузки банка')
  }
  if (upgradeV5 || rollbackV5) {
    console.log(await applyBankV5(db, upgradeV5 ? 'upgrade' : 'rollback', dryRun))
    return
  }
  if (upgrade || rollback) {
    const direction = upgrade ? 'upgrade' : 'rollback'
    console.log(await applyBankV4(db, direction, dryRun))
    return
  }

  if (sync) {
    await syncTexts(questions, dryRun)
    return
  }
  if (dryRun) { throw new Error('--dry-run требует режима синхронизации, обновления или отката') }

  if (fresh) {
    // ⚠️ Пересборка: удаляет всё и заливает дамп целиком. Только пустая/пересобираемая база.
    console.log(`[--fresh] Полная пересборка банка ${QUESTION_BANK_VERSION}`)
    const deleted = await db.quizQuestion.deleteMany()
    if (deleted.count > 0) {
      console.log(`Удалено ${deleted.count} старых вопросов`)
    }
  }
  const initialize = QUESTION_BANK_VERSION === 5 ? applyBankV5 : applyBankV4
  console.log(await initialize(db, 'upgrade', false, true))
}

main()
  .catch((e) => {
    console.error('Ошибка seed:', e)
    process.exit(1)
  })
  .finally(() => process.exit(0))
