'use client'

import { Button, Spinner, Stack, Text } from '@chakra-ui/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { EmailCodePanel, type EmailCodePanelProps } from './email-code-panel'
import { type EmailSignInActions, type EmailSignInLink, readEmailSignInLink } from './email-sign-in-actions'
import { useEmailCodeVerification } from './use-email-code-verification'

const errorMessages: Record<string, string> = {
  EMAIL_SIGN_IN_DELIVERY_FAILED: 'Не удалось отправить письмо. Попробуйте ещё раз.',
  EMAIL_SIGN_IN_RATE_LIMITED: 'Подождите перед повторной отправкой.',
  TOO_MANY_REQUESTS: 'Слишком много запросов. Попробуйте позже.',
  EMAIL_SIGN_IN_INVALID: 'Ссылка или код недействительны.',
  EMAIL_SIGN_IN_EXPIRED: 'Срок действия письма истёк. Запросите новое.',
  EMAIL_SIGN_IN_ATTEMPTS: 'Слишком много неверных кодов. Запросите новое письмо.',
  EMAIL_SIGN_IN_RESTART: 'Начните вход заново.',
}

function getErrorMessage(code?: string): string {
  return (code && Object.hasOwn(errorMessages, code) ? errorMessages[code] : undefined)
    ?? 'Не удалось продолжить вход. Попробуйте ещё раз.'
}

export interface EmailSignInFlowTexts {
  editEmail: string
  confirmed: string
  continue: string
  checkingSession: string
  noSession: string
  invalidLink: string
  confirmLink: string
  codePanel?: EmailCodePanelProps['texts']
}

const DEFAULT_TEXTS: EmailSignInFlowTexts = {
  editEmail: 'Изменить адрес',
  confirmed: 'Почта подтверждена',
  continue: 'Продолжить',
  checkingSession: 'Проверяем, выполнен ли вход в этом браузере',
  noSession: 'Войдите в этом браузере, чтобы продолжить.',
  invalidLink: 'Ссылка недействительна. Запросите новое письмо.',
  confirmLink: 'Подтвердить вход',
  codePanel: { title: 'Введите код из письма', verified: 'Выполняется вход…' },
}

interface EmailSignInPresentation {
  texts?: Partial<EmailSignInFlowTexts>
  translateError?: (code?: string) => string
  /** Сигнал сессии и переход на проверенный маршрут после успешного POST. */
  onSignedIn: (callbackURL: string) => void | Promise<void>
}

export interface EmailSignInFlowProps extends EmailSignInPresentation {
  actions: Pick<EmailSignInActions, 'request' | 'resend' | 'confirmCode'>
  initialEmail?: string
  callbackURL?: string
  renderEmailForm: (props: {
    initialEmail: string
    disabled: boolean
    onSubmit: (email: string) => Promise<void>
  }) => ReactNode
  renderCodeForm: EmailCodePanelProps['renderCodeForm']
  /** Только для ожидающего подтверждения адреса. Проверка сессии должна сопоставить владельца с запросом. */
  verification?: {
    streamUrl?: string
    checkSession: (email: string) => Promise<boolean>
  }
}

/** Форма общего входа. Поля рендерит приложение своим инстансом createForm. */
export function EmailSignInFlow({
  actions,
  initialEmail = '',
  callbackURL,
  onSignedIn,
  renderEmailForm,
  renderCodeForm,
  verification,
  texts: overrides,
  translateError = getErrorMessage,
}: EmailSignInFlowProps) {
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const texts = { ...DEFAULT_TEXTS, ...overrides }

  async function request(value: string) {
    if (sending) {
      return
    }
    setSending(true)
    setError('')
    const address = value.trim()
    setEmail(address)
    try {
      const result = await actions.request(address, callbackURL)
      if (result.ok) {
        setSent(true)
      } else {
        setError(translateError(result.code))
      }
    } catch {
      setError(translateError())
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <EmailSignInCode
        actions={actions}
        email={email}
        callbackURL={callbackURL}
        renderCodeForm={renderCodeForm}
        verification={verification}
        onSignedIn={onSignedIn}
        onEdit={() => setSent(false)}
        texts={texts}
        translateError={translateError}
      />
    )
  }

  return (
    <Stack gap={4}>
      {renderEmailForm({ initialEmail: email, disabled: sending, onSubmit: request })}
      {error && <Text role="alert" color="fg.error">{error}</Text>}
    </Stack>
  )
}

interface CodeProps extends
  Pick<
    EmailSignInFlowProps,
    'actions' | 'callbackURL' | 'onSignedIn' | 'renderCodeForm' | 'verification'
  >
{
  email: string
  onEdit: () => void
  texts: EmailSignInFlowTexts
  translateError: (code?: string) => string
}

function EmailSignInCode({
  actions,
  email,
  callbackURL,
  onSignedIn,
  renderCodeForm,
  verification,
  onEdit,
  texts,
  translateError,
}: CodeProps) {
  const [session, setSession] = useState<'checking' | 'present' | 'absent'>('checking')
  const state = useEmailCodeVerification({
    streamEnabled: Boolean(verification),
    streamUrl: verification?.streamUrl,
    keepStreamDuringVerification: true,
    translateError,
    verify: actions.confirmCode,
    resend: actions.resend,
    onVerified: ({ callbackURL }) => onSignedIn(callbackURL),
    onVerifiedInOtherTab: () => {
      void verification?.checkSession(email).then(
        (present) => setSession(present ? 'present' : 'absent'),
        () => setSession('absent'),
      )
    },
  })

  return (
    <Stack gap={4}>
      <EmailCodePanel
        email={email}
        state={state}
        renderCodeForm={renderCodeForm}
        texts={{ ...DEFAULT_TEXTS.codePanel, ...texts.codePanel }}
        elsewhere={
          <Stack gap={3} role="status">
            <Text fontWeight="medium">{texts.confirmed}</Text>
            {session === 'checking' && <Spinner aria-label={texts.checkingSession} />}
            {session === 'absent' && <Text>{texts.noSession}</Text>}
            {session === 'present' && <Button onClick={() => onSignedIn(callbackURL ?? '/')}>{texts.continue}</Button>}
          </Stack>
        }
      />
      {(state.status === 'idle' || (state.status === 'verifiedElsewhere' && session === 'absent')) && (
        <Button variant="ghost" alignSelf="start" disabled={state.isResending} onClick={onEdit}>
          {texts.editEmail}
        </Button>
      )}
    </Stack>
  )
}

export interface EmailSignInLinkConfirmationProps extends EmailSignInPresentation {
  confirmLink: EmailSignInActions['confirmLink']
}

/** GET загружает страницу. Доказательство из фрагмента отправляется только по нажатию. */
export function EmailSignInLinkConfirmation({
  confirmLink,
  onSignedIn,
  texts: overrides,
  translateError = getErrorMessage,
}: EmailSignInLinkConfirmationProps) {
  const [link, setLink] = useState<EmailSignInLink | null>()
  const [submitting, setSubmitting] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const texts = { ...DEFAULT_TEXTS, ...overrides }

  useEffect(() => {
    const readLink = () => setLink(readEmailSignInLink(window.location.hash))
    readLink()
    window.addEventListener('hashchange', readLink)
    return () => window.removeEventListener('hashchange', readLink)
  }, [])

  async function confirm() {
    if (!link || pending.current) {
      return
    }
    pending.current = true
    setSubmitting(true)
    setError('')
    try {
      const result = await confirmLink(link)
      if (!result.ok) {
        setError(translateError(result.code))
        return
      }
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
      setCompleted(true)
      await onSignedIn(result.callbackURL)
    } catch {
      setError(translateError())
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  if (link === undefined) {
    return null
  }
  if (!link) {
    return <Text role="alert">{texts.invalidLink}</Text>
  }
  return (
    <Stack gap={4}>
      <Button disabled={completed} loading={submitting} onClick={confirm}>{texts.confirmLink}</Button>
      {error && <Text role="alert" color="fg.error">{error}</Text>}
    </Stack>
  )
}
