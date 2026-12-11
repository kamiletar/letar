/**
 * Серверная часть WebAuthn / Passkeys для Ключницы.
 *
 * Использует @simplewebauthn/server для верификации WebAuthn assertion/attestation.
 * Better Auth 1.6.x не включает passkey плагин, поэтому реализовано вручную.
 *
 * Эндпоинты (в api/passkey/route.ts):
 *   POST /api/passkey/register/options   — options для регистрации нового ключа
 *   POST /api/passkey/register/verify    — верификация регистрации
 *   POST /api/passkey/authenticate/options — options для входа по ключу
 *   POST /api/passkey/authenticate/verify  — верификация входа → создать сессию
 */

import { rawOrm } from '@/lib/db'
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransportFuture,
  PublicKeyCredentialDescriptorJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server'
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'

export const RP_ID = process.env.WEBAUTHN_RP_ID || 'letar.best'
export const RP_NAME = 'Ключница letar.best'
export const RP_ORIGIN = process.env.BETTER_AUTH_URL || 'https://auth.letar.best'

// Время жизни challenge (2 минуты)
const CHALLENGE_TTL_MS = 2 * 60 * 1000

// Два маршрута регистрации собираются в независимые Next-модули.
// Таблица Verification доступна из обоих маршрутов и из нескольких процессов.
const CHALLENGE_PREFIX = 'auth-hub:passkey:'
let nextCleanupAt = 0

async function setChallenge(key: string, challenge: string) {
  const id = CHALLENGE_PREFIX + key
  const now = Date.now()
  await rawOrm.verification.create({
    data: { id, identifier: id, value: challenge, expiresAt: new Date(now + CHALLENGE_TTL_MS) },
  })
  if (now >= nextCleanupAt) {
    nextCleanupAt = now + CHALLENGE_TTL_MS
    void rawOrm.verification.deleteMany({
      where: { identifier: { startsWith: CHALLENGE_PREFIX }, expiresAt: { lte: new Date(now) } },
    }).catch(() => {
      nextCleanupAt = Date.now() + 30_000
    })
  }
}

async function getChallenge(key: string) {
  const entry = await rawOrm.verification.findFirst({
    where: { id: CHALLENGE_PREFIX + key, expiresAt: { gt: new Date() } },
    select: { value: true },
  })
  return entry?.value ?? null
}

async function consumeChallenge(key: string) {
  const { count } = await rawOrm.verification.deleteMany({
    where: { id: CHALLENGE_PREFIX + key, expiresAt: { gt: new Date() } },
  })
  return count === 1
}

function readChallenge(clientDataJSON?: string): string | null {
  if (!clientDataJSON) {
    return null
  }
  try {
    const { challenge } = JSON.parse(Buffer.from(clientDataJSON, 'base64url').toString()) as { challenge?: unknown }
    return typeof challenge === 'string' && /^[A-Za-z0-9_-]{43}$/.test(challenge) ? challenge : null
  } catch {
    return null
  }
}

// ========================================
// Регистрация
// ========================================

export async function generatePasskeyRegistrationOptions(userId: string, userName: string, userEmail: string) {
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: RP_ID,
    userName: userEmail,
    userDisplayName: userName || userEmail,
    attestationType: 'none',
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
      authenticatorAttachment: 'platform',
    },
    // WebAuthn user handle = userId
    userID: new TextEncoder().encode(userId),
  })

  await setChallenge(`reg:${userId}:${options.challenge}`, options.challenge)
  return options
}

export async function verifyPasskeyRegistration(
  userId: string,
  response: RegistrationResponseJSON,
  deviceName?: string,
) {
  const challenge = readChallenge(response.response?.clientDataJSON)
  const key = `reg:${userId}:${challenge}`
  const expectedChallenge = challenge && await getChallenge(key)
  if (!expectedChallenge) {
    throw new Error('Challenge не найден или истёк. Повторите регистрацию.')
  }

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: RP_ORIGIN,
    expectedRPID: RP_ID,
    requireUserVerification: false,
  })

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error('Верификация passkey не прошла')
  }

  if (!await consumeChallenge(key)) {
    throw new Error('Challenge уже использован или истёк. Повторите регистрацию.')
  }

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo

  return {
    id: credential.id,
    publicKey: Buffer.from(credential.publicKey),
    userId,
    webAuthnUserId: userId,
    counter: BigInt(credential.counter),
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
    transports: credential.transports ? JSON.stringify(credential.transports) : null,
    name: deviceName || null,
  }
}

// ========================================
// Аутентификация
// ========================================

export async function generatePasskeyAuthenticationOptions(
  existingPasskeys: Array<{ id: string; transports: string | null }>,
) {
  const allowCredentials: PublicKeyCredentialDescriptorJSON[] = existingPasskeys.map((pk) => ({
    id: pk.id,
    type: 'public-key' as const,
    transports: pk.transports ? (JSON.parse(pk.transports) as AuthenticatorTransportFuture[]) : undefined,
  }))

  const options = await generateAuthenticationOptions({
    rpID: RP_ID,
    allowCredentials,
    userVerification: 'preferred',
  })

  // challenge хранится по временному ключу (до verify знаем только credentialId)
  await setChallenge(`auth:${options.challenge}`, options.challenge)
  return options
}

export async function verifyPasskeyAuthentication(
  response: AuthenticationResponseJSON,
  passkey: {
    id: string
    publicKey: Buffer
    counter: bigint
    transports: string | null
  },
) {
  const challenge = readChallenge(response.response?.clientDataJSON)
  const key = `auth:${challenge}`
  const expectedChallenge = challenge && await getChallenge(key)

  if (!expectedChallenge) {
    throw new Error('Challenge не найден или истёк.')
  }

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: RP_ORIGIN,
    expectedRPID: RP_ID,
    requireUserVerification: false,
    credential: {
      id: passkey.id,
      publicKey: new Uint8Array(passkey.publicKey),
      counter: Number(passkey.counter),
      transports: passkey.transports ? (JSON.parse(passkey.transports) as AuthenticatorTransportFuture[]) : undefined,
    },
  })

  if (!verification.verified) {
    throw new Error('Passkey аутентификация не прошла')
  }

  if (!await consumeChallenge(key)) {
    throw new Error('Challenge уже использован или истёк.')
  }

  return {
    newCounter: BigInt(verification.authenticationInfo.newCounter),
  }
}
