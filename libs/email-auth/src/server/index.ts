export { EMAIL_CODE_DEFAULTS } from './email-code-defaults'
export { EMAIL_SIGN_IN_DEFAULTS, emailSignIn, type EmailSignInOptions } from './plugin'
export { createPostgresEmailSignInStore, EMAIL_SIGN_IN_POSTGRES_DDL, type EmailSignInPostgresClient } from './postgres'
export type { EmailSignInChallenge, EmailSignInProof, EmailSignInRedemption, EmailSignInStore } from './store'
