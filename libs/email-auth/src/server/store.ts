/** Начатый вход можно повторить после истечения письма, пока действует привязка браузера. */
export const EMAIL_SIGN_IN_BROWSER_BINDING_TTL_SEC = 1800

export interface EmailSignInChallenge {
  id: string
  recipient: string
  callbackURL: string
  rateKey: string
  codeProof: string
  linkProof: string
  expiresAt: number
}

export type EmailSignInProof =
  | { kind: 'code'; browserKey: string; proof: string; maxAttempts: number }
  | { kind: 'link'; challengeId: string; proof: string }

export type EmailSignInRedemption =
  | { status: 'accepted'; recipient: string; callbackURL: string; browserKey: string; challengeId: string }
  | { status: 'invalid' | 'expired' | 'attempts' }

export interface EmailSignInStore {
  claimDelivery(rateKey: string, now: number, retryAt: number): Promise<boolean>
  getCurrent(browserKey: string): Promise<EmailSignInChallenge | null>
  reserve(
    browserKey: string,
    pending: EmailSignInChallenge,
    now: number,
    replacesId?: string,
  ): Promise<boolean>
  settle(browserKey: string, pendingId: string, delivered: boolean, now: number): Promise<boolean>
  /** Проверяет доказательство, учитывает попытку и потребляет запрос в одной атомарной операции. */
  redeem(proof: EmailSignInProof, now: number): Promise<EmailSignInRedemption>
  markVerified(browserKey: string, challengeId: string, now: number): Promise<void>
  getVerificationStatus(browserKey: string, now: number): Promise<'pending' | 'verified' | 'closed'>
}
