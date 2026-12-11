import {
  EMAIL_SIGN_IN_BROWSER_BINDING_TTL_SEC,
  type EmailSignInChallenge,
  type EmailSignInRedemption,
  type EmailSignInStore,
} from './store'

/** Добавляется в SQL-миграцию приложения. Таблицы принадлежат auth-контуру. */
export const EMAIL_SIGN_IN_POSTGRES_DDL = [
  `CREATE TABLE letar_email_sign_in (
    browser_key text PRIMARY KEY,
    current_challenge jsonb,
    pending_challenge jsonb,
    redeemed_challenge_id text,
    verified_at bigint,
    attempts integer NOT NULL DEFAULT 0,
    touched_at bigint NOT NULL
  )`,
  `CREATE UNIQUE INDEX letar_email_sign_in_current_id
    ON letar_email_sign_in ((current_challenge->>'id'))
    WHERE current_challenge IS NOT NULL`,
  'CREATE INDEX letar_email_sign_in_touched_at ON letar_email_sign_in (touched_at)',
  `CREATE TABLE letar_email_sign_in_rate (
    rate_key text PRIMARY KEY,
    retry_at bigint NOT NULL
  )`,
] as const

/** Структурный интерфейс нативного PrismaClient, без зависимости от схемы конкретного приложения. */
export interface EmailSignInPostgresClient {
  $queryRaw<T>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>
  $executeRaw(query: TemplateStringsArray, ...values: unknown[]): Promise<number>
}

export function createPostgresEmailSignInStore(db: EmailSignInPostgresClient): EmailSignInStore & {
  /** Периодическая уборка запросов старше привязки браузера и истёкших лимитов доставки. */
  pruneExpired(now?: number): Promise<void>
} {
  return {
    async claimDelivery(rateKey, now, retryAt) {
      const rows = await db.$executeRaw`
        INSERT INTO letar_email_sign_in_rate (rate_key, retry_at)
        VALUES (${rateKey}, ${retryAt}::bigint)
        ON CONFLICT (rate_key) DO UPDATE SET retry_at = EXCLUDED.retry_at
        WHERE letar_email_sign_in_rate.retry_at <= ${now}::bigint
      `
      return rows === 1
    },

    async getCurrent(browserKey) {
      const [row] = await db.$queryRaw<{ current_challenge: EmailSignInChallenge | null }[]>`
        SELECT current_challenge
        FROM letar_email_sign_in WHERE browser_key = ${browserKey}
      `
      return row?.current_challenge ?? null
    },

    async reserve(browserKey, pending, now, replacesId) {
      const payload = JSON.stringify(pending)
      const rows = replacesId
        ? await db.$executeRaw`
            UPDATE letar_email_sign_in
            SET pending_challenge = ${payload}::jsonb, touched_at = ${now}::bigint
            WHERE browser_key = ${browserKey} AND current_challenge->>'id' = ${replacesId}
          `
        : await db.$executeRaw`
            INSERT INTO letar_email_sign_in (browser_key, pending_challenge, touched_at)
            VALUES (${browserKey}, ${payload}::jsonb, ${now}::bigint)
            ON CONFLICT (browser_key) DO NOTHING
          `
      return rows === 1
    },

    async settle(browserKey, pendingId, delivered, now) {
      const rows = await db.$executeRaw`
        UPDATE letar_email_sign_in
        SET current_challenge = CASE WHEN ${delivered}::boolean THEN pending_challenge ELSE current_challenge END,
            attempts = CASE WHEN ${delivered}::boolean THEN 0 ELSE attempts END,
            redeemed_challenge_id = CASE WHEN ${delivered}::boolean THEN NULL ELSE redeemed_challenge_id END,
            verified_at = CASE WHEN ${delivered}::boolean THEN NULL ELSE verified_at END,
            pending_challenge = NULL,
            touched_at = ${now}::bigint
        WHERE browser_key = ${browserKey} AND pending_challenge->>'id' = ${pendingId}
      `
      return rows === 1
    },

    async redeem(proof, now) {
      const byCode = proof.kind === 'code'
      const browserKey = byCode ? proof.browserKey : null
      const challengeId = byCode ? null : proof.challengeId
      const maxAttempts = byCode ? proof.maxAttempts : 0
      // SELECT FOR UPDATE сериализует проверку по коду, переход по ссылке и замену
      // запроса. После ожидания блокировки PostgreSQL перечитывает изменённую строку.
      const [row] = await db.$queryRaw<{
        status: EmailSignInRedemption['status']
        recipient: string | null
        callback_url: string | null
        browser_key: string
        challenge_id: string
      }[]>`
        WITH candidate AS MATERIALIZED (
          SELECT browser_key, current_challenge, attempts
          FROM letar_email_sign_in
          WHERE current_challenge IS NOT NULL AND (
            browser_key = ${browserKey} OR current_challenge->>'id' = ${challengeId}
          )
          FOR UPDATE
        ), checked AS MATERIALIZED (
          SELECT browser_key, current_challenge,
            CASE
              WHEN (current_challenge->>'expiresAt')::bigint <= ${now}::bigint THEN 'expired'
              WHEN ${byCode}::boolean AND attempts >= ${maxAttempts}::integer THEN 'attempts'
              WHEN current_challenge->>(CASE WHEN ${byCode}::boolean THEN 'codeProof' ELSE 'linkProof' END)
                = ${proof.proof} THEN 'accepted'
              ELSE 'invalid'
            END AS status
          FROM candidate
        ), updated AS (
          UPDATE letar_email_sign_in AS target
          SET current_challenge = CASE WHEN checked.status = 'accepted' THEN NULL ELSE target.current_challenge END,
              pending_challenge = CASE WHEN checked.status = 'accepted' THEN NULL ELSE target.pending_challenge END,
              attempts = CASE WHEN checked.status = 'invalid' THEN target.attempts + 1 ELSE target.attempts END,
              redeemed_challenge_id = CASE WHEN checked.status = 'accepted' THEN checked.current_challenge->>'id'
                ELSE target.redeemed_challenge_id END,
              touched_at = ${now}::bigint
          FROM checked
          WHERE target.browser_key = checked.browser_key
            AND (checked.status = 'accepted' OR (checked.status = 'invalid' AND ${byCode}::boolean))
          RETURNING target.browser_key
        )
        SELECT checked.status, checked.browser_key, checked.current_challenge->>'id' AS challenge_id,
               CASE WHEN checked.status = 'accepted' THEN checked.current_challenge->>'recipient' END AS recipient,
               CASE WHEN checked.status = 'accepted' THEN checked.current_challenge->>'callbackURL' END AS callback_url
        FROM checked
        LEFT JOIN updated ON checked.browser_key = updated.browser_key
      `
      if (row?.status === 'accepted' && row.recipient && row.callback_url) {
        return {
          status: 'accepted',
          recipient: row.recipient,
          callbackURL: row.callback_url,
          browserKey: row.browser_key,
          challengeId: row.challenge_id,
        }
      }
      return { status: row?.status === 'expired' || row?.status === 'attempts' ? row.status : 'invalid' }
    },

    async markVerified(browserKey, challengeId, now) {
      await db.$executeRaw`
        UPDATE letar_email_sign_in SET verified_at = ${now}::bigint
        WHERE browser_key = ${browserKey} AND redeemed_challenge_id = ${challengeId}
      `
    },

    async getVerificationStatus(browserKey, now) {
      const before = now - EMAIL_SIGN_IN_BROWSER_BINDING_TTL_SEC * 1000
      const [row] = await db.$queryRaw<{ status: 'pending' | 'verified' | 'closed' }[]>`
        SELECT CASE
          WHEN verified_at IS NOT NULL THEN 'verified'
          WHEN (current_challenge->>'expiresAt')::bigint > ${now}::bigint
            OR redeemed_challenge_id IS NOT NULL THEN 'pending'
          ELSE 'closed'
        END AS status
        FROM letar_email_sign_in
        WHERE browser_key = ${browserKey} AND touched_at > ${before}::bigint
      `
      return row?.status ?? 'closed'
    },

    async pruneExpired(now = Date.now()) {
      const before = now - EMAIL_SIGN_IN_BROWSER_BINDING_TTL_SEC * 1000
      await db.$executeRaw`DELETE FROM letar_email_sign_in WHERE touched_at < ${before}::bigint`
      await db.$executeRaw`DELETE FROM letar_email_sign_in_rate WHERE retry_at < ${now}::bigint`
    },
  }
}
