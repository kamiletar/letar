'use client'

import { finishHubSignIn } from '@/lib/session-sync'
import { createEmailSignInActions, EmailSignInLinkConfirmation } from '@letar/pin-auth/client'

const { confirmLink } = createEmailSignInActions()

export function ConfirmEmailSignIn() {
  return <EmailSignInLinkConfirmation confirmLink={confirmLink} onSignedIn={finishHubSignIn} />
}
