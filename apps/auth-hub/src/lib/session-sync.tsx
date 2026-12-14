'use client'

import { AuthSessionSync, notifyAuthSessionChanged } from '@letar/email-auth/next'
import { authClient } from './auth-client'

const HUB_SESSION_SCOPE = 'auth-hub'

export function HubSessionSync() {
  return <AuthSessionSync scope={HUB_SESSION_SCOPE} authClient={authClient} />
}

export function notifyHubSessionChanged() {
  notifyAuthSessionChanged(HUB_SESSION_SCOPE)
}

export function finishHubSignIn(callbackURL: string) {
  notifyHubSessionChanged()
  window.location.assign(callbackURL)
}
