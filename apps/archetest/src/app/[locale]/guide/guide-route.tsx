'use client'

import { Link } from '@/i18n/navigation'
import { useSession } from '@/lib/auth-client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { GuideReader } from '../_components/guide-reader'
import type { GuideProfileInput } from '../_lib/guide-profile'
import { readPendingQuiz } from '../_lib/quiz-pending'
import { makeGuideInput } from './guide-input'

type Lang = 'ru' | 'en'

function EmptyGuide({ lang, guest }: { lang: Lang; guest: boolean }) {
  const ru = lang === 'ru'
  const login = '/sign-in?callbackURL=' + encodeURIComponent(ru ? '/guide' : '/en/guide')
  return (
    <section className="guide-reader" data-horizon="auto">
      <div className="guide-intro">
        <h1 className="hz-chapter">{ru ? 'Инструкция ко мне' : 'A guide to me'}</h1>
        <h2 className="hz-title">{ru ? 'Вымышленный пример' : 'Fictional example'}</h2>
        <blockquote className="hz-quote">
          {ru
            ? 'После работы я люблю немного побыть один. Если идёшь гулять, всё равно позови меня. Когда захочу компании, я и сам могу спросить, свободен ли ты.'
            : 'After work I like a little time alone. If you’re going for a walk, please still invite me. When I feel like company, I can also ask if you’re free.'}
        </blockquote>
        <p className="hz-copy">
          {ru
            ? 'Ваша инструкция появится здесь после первой порции вопросов.'
            : 'Your own guide will appear here after your first set of questions.'}
        </p>
        <div className="hz-row">
          <Link className="hz-button" href="/test" prefetch={false}>{ru ? 'Перейти к тесту' : 'Take the test'}</Link>
          {guest && <a className="hz-link" href={login}>{ru ? 'Войти со своим профилем' : 'Sign in with my profile'}
          </a>}
        </div>
      </div>
    </section>
  )
}

function GuestGuide({ lang }: { lang: Lang }) {
  const [input, setInput] = useState<GuideProfileInput | null | undefined>(undefined)
  useEffect(() => {
    const result = readPendingQuiz(null)
    // oxlint-disable-next-line react/set-state-in-effect -- результат этой вкладки доступен только после гидратации.
    setInput(
      result?.mode === 'full' && result.previewScores
        ? makeGuideInput({
          source: 'session',
          date: result.calculatedAt ?? null,
          bankVersion: result.bankVersion ?? 3,
          scoringVersion: 2,
          scores: result.previewScores,
          relevantCounts: result.previewRelevantCounts,
        })
        : null,
    )
  }, [])
  if (input === undefined) { return <LoadingGuide lang={lang} /> }
  return input ? <GuideReader lang={lang} owner={null} input={input} standalone /> : <EmptyGuide lang={lang} guest />
}

function LoadingGuide({ lang }: { lang: Lang }) {
  return (
    <p className="guide-reader" data-horizon="auto" role="status">
      {lang === 'ru' ? 'Открываем инструкцию…' : 'Opening your guide…'}
    </p>
  )
}

export function GuideRoute({ owner, lang, input, unavailable = false }: {
  owner: string | null
  lang: Lang
  input: GuideProfileInput | null
  unavailable?: boolean
}) {
  const { data: session, isPending } = useSession()
  const router = useRouter()
  const sameViewer = (session?.user.id ?? null) === owner
  useEffect(() => {
    if (!isPending && !sameViewer) { router.refresh() }
  }, [isPending, sameViewer, router])
  if (isPending || !sameViewer) { return <LoadingGuide lang={lang} /> }
  if (!owner) { return <GuestGuide lang={lang} /> }
  if (unavailable) {
    return (
      <section className="guide-reader" data-horizon="auto">
        <div className="guide-intro">
          <h1 className="hz-chapter">{lang === 'ru' ? 'Инструкция ко мне' : 'A guide to me'}</h1>
          <p role="status">{lang === 'ru' ? 'Не удалось загрузить профиль.' : 'Your profile could not be loaded.'}</p>
          <button type="button" className="hz-button" onClick={() => router.refresh()}>
            {lang === 'ru' ? 'Повторить' : 'Try again'}
          </button>
        </div>
      </section>
    )
  }
  return input
    ? <GuideReader lang={lang} owner={owner} input={input} standalone />
    : <EmptyGuide lang={lang} guest={false} />
}
