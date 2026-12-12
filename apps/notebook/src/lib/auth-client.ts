'use client'

import { createAuthClientWithOAuth, createSignInWithLetarAuth } from '@letar/auth/client'

export const authClient = createAuthClientWithOAuth({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
})

export const NOTEBOOK_SESSION_SCOPE = 'notebook'

/** Вход через Ключницу, единственный способ входа */
export const signInWithLetarAuth = createSignInWithLetarAuth(authClient, { defaultCallbackURL: '/login/complete' })
