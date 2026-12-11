/** Общие дефолты `emailOTP` для всех потребителей (R1 PLAN_EMAIL_CODE.md) — не расходиться. */
export const EMAIL_CODE_DEFAULTS = {
  otpLength: 6,
  expiresInSec: 600,
  allowedAttempts: 5,
} as const
