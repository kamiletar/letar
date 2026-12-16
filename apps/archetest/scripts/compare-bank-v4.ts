import { parsePostgresUrl } from '@letar/pg-url'
import { ZenStackClient } from '@zenstackhq/orm'
import { PostgresDialect } from 'kysely'
import { Pool } from 'pg'
import { schema } from '../src/generated/schema'
import { readBankImpact } from './bank-v4-impact'

if (!process.env.DATABASE_URL) { throw new Error('Задайте DATABASE_URL защищённой копии') }
const pool = new Pool(parsePostgresUrl(process.env.DATABASE_URL))
const db = new ZenStackClient(schema, { dialect: new PostgresDialect({ pool }) as never })

async function main() {
  try {
    process.stdout.write(JSON.stringify(await readBankImpact(db), null, 2) + '\n')
  } finally {
    await pool.end()
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Не удалось сверить снимок банка')
  process.exitCode = 1
})
