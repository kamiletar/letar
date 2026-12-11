'use client'

import { useCallback, useRef, useState } from 'react'
import { useResendCountdown } from './use-resend-countdown'
import { useVerificationStream } from './use-verification-stream'

export type EmailCodeVerificationStatus = 'idle' | 'verifying' | 'verified' | 'verifiedElsewhere'

export type VerifyResult<Data extends object = object> =
  | ({ ok: true } & Data)
  | { ok: false; code?: string; message?: string }
export type ResendResult = { ok: true } | { ok: false; code?: string; message?: string }

export interface UseEmailCodeVerificationConfig<Data extends object = object> {
  /** Длина кода (по умолчанию 6) */
  codeLength?: number
  /** Cooldown повторной отправки, секунды (по умолчанию 60) */
  resendCooldownSeconds?: number
  /** URL SSE-потока подтверждения (по умолчанию /api/auth/verification-stream) */
  streamUrl?: string
  /** Включить SSE-подписку (по умолчанию true) */
  streamEnabled?: boolean
  /** Продолжать наблюдение за подтверждением во время и после неудачной проверки кода. */
  keepStreamDuringVerification?: boolean
  translateError?: (code?: string) => string
  /** Проверка кода — приложение вызывает свой authClient */
  verify: (code: string) => Promise<VerifyResult<Data>>
  /** Повторная отправка — приложение вызывает свой authClient */
  resend: () => Promise<ResendResult>
  /** Код принят, сессия создана */
  onVerified: (result: { ok: true } & Data) => void | Promise<void>
  /** Подтверждено в другой вкладке/устройстве */
  onVerifiedInOtherTab?: () => void
}

export interface UseEmailCodeVerificationResult {
  status: EmailCodeVerificationStatus
  error: string
  isVerifying: boolean
  isResending: boolean
  canResend: boolean
  resendSecondsLeft: number
  /** Меняется после успешного resend — передавать как `key` формы кода, чтобы сбросить её */
  formKey: number
  submitCode: (code: string) => Promise<void>
  resendCode: () => Promise<void>
  clearError: () => void
}

function isNextRedirectError(err: unknown): boolean {
  if (!(err instanceof Error)) {
    return false
  }
  const digest = (err as { digest?: unknown }).digest
  return err.message === 'NEXT_REDIRECT' || (typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT'))
}

function translateVerifyError(result: { code?: string }, httpStatus?: number): string {
  switch (result.code) {
    case 'INVALID_OTP':
      return 'Неверный код'
    case 'OTP_EXPIRED':
      return 'Код истёк — отправьте новый'
    case 'TOO_MANY_ATTEMPTS':
      return 'Слишком много попыток — отправьте новый код'
    default:
      if (httpStatus === 429 || result.code === 'TOO_MANY_REQUESTS') {
        return 'Слишком часто. Подождите минуту'
      }
      return 'Не удалось проверить код. Попробуйте ещё раз'
  }
}

/**
 * Хук верификации email кодом из письма (PLAN_EMAIL_CODE.md §0.5) — проверка кода, повторная
 * отправка с отсчётом и SSE-подписка на подтверждение в другой вкладке/устройстве.
 *
 * Приложение передаёт `verify`/`resend` как тонкие обёртки над своим `authClient` — хук не знает
 * о конкретном better-auth клиенте.
 */
export function useEmailCodeVerification<Data extends object = object>(
  config: UseEmailCodeVerificationConfig<Data>,
): UseEmailCodeVerificationResult {
  const {
    resendCooldownSeconds = 60,
    streamUrl,
    streamEnabled = true,
    keepStreamDuringVerification = false,
    translateError = (code?: string) => translateVerifyError({ code }),
    verify,
    resend,
    onVerified,
    onVerifiedInOtherTab,
  } = config

  const [status, setStatus] = useState<EmailCodeVerificationStatus>('idle')
  const [error, setError] = useState('')
  const [isResending, setIsResending] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const operation = useRef(false)
  const verifyingCode = useRef(false)
  const verifiedDuringCodeCheck = useRef(false)

  const {
    secondsLeft: resendSecondsLeft,
    canResend,
    reset: resetCountdown,
  } = useResendCountdown({ initialSeconds: resendCooldownSeconds })

  const { close: closeStream } = useVerificationStream({
    streamUrl,
    enabled: streamEnabled && status !== 'verified' && status !== 'verifiedElsewhere',
    onVerified: () => {
      if (verifyingCode.current) {
        verifiedDuringCodeCheck.current = true
        return
      }
      setStatus('verifiedElsewhere')
      onVerifiedInOtherTab?.()
    },
  })

  const submitCode = useCallback(
    async (code: string) => {
      if (status !== 'idle' || operation.current) {
        return
      }

      operation.current = true
      verifyingCode.current = true
      verifiedDuringCodeCheck.current = false
      if (!keepStreamDuringVerification) {
        closeStream()
      }
      setStatus('verifying')
      setError('')

      // Событие потока, пришедшее во время запроса, учитываем только при его неудаче.
      function reportFailure(code?: string) {
        if (verifiedDuringCodeCheck.current) {
          setStatus('verifiedElsewhere')
          onVerifiedInOtherTab?.()
        } else {
          setStatus('idle')
          setError(translateError(code))
        }
      }

      try {
        const result = await verify(code)
        if (result.ok) {
          closeStream()
          setStatus('verified')
          await onVerified(result)
        } else {
          reportFailure(result.code)
        }
      } catch (err) {
        if (isNextRedirectError(err)) {
          throw err
        }
        reportFailure()
      } finally {
        verifyingCode.current = false
        operation.current = false
      }
    },
    [status, verify, onVerified, closeStream, translateError, keepStreamDuringVerification, onVerifiedInOtherTab],
  )

  const resendCode = useCallback(async () => {
    if (operation.current) {
      return
    }
    operation.current = true
    setIsResending(true)
    setError('')

    try {
      const result = await resend()
      if (result.ok) {
        resetCountdown()
        setFormKey((k) => k + 1)
      } else {
        setError(translateError(result.code))
      }
    } catch (err) {
      if (isNextRedirectError(err)) {
        throw err
      }
      setError('Не удалось отправить код')
    } finally {
      operation.current = false
      setIsResending(false)
    }
  }, [resend, resetCountdown, translateError])

  const clearError = useCallback(() => setError(''), [])

  return {
    status,
    error,
    isVerifying: status === 'verifying',
    isResending,
    canResend,
    resendSecondsLeft,
    formKey,
    submitCode,
    resendCode,
    clearError,
  }
}
