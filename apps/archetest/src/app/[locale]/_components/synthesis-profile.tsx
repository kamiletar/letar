'use client'

import { useLocale, useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type ReactNode, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuChevronRight } from 'react-icons/lu'
import {
  formatArchetypeName,
  getPersonalityType,
  isEverydayScale,
  type PersonalityTypeCode,
} from '../_data/personality-types'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { topics } from '../_lib/experience-topics'
import { buildGuideProfile } from '../_lib/guide-profile'
import { buildPersonalBook } from '../_lib/personal-book'
import { experiments } from '../_lib/profile-experiments'
import { buildProfileInsights, type ProfileInsight, tentativeInsightNote } from '../_lib/profile-insights'
import { CHARACTER_CODES, formatProfilePercent } from '../_lib/profile-sections'
import { SCORING_VERSION } from '../_lib/scoring-core'
import { traitName } from '../_lib/synthesis-traits'
import { makeGuideInput } from '../guide/guide-input'
import { BeyondCharacter, CharacterPortrait } from './character-portrait'
import { insightConversation } from './insight-conversation'
import { BookOverview, PageEnd } from './personal-book'
import { PersonalNotes, PortraitBook } from './portrait-book'
import { PortraitCard } from './portrait-card'
import { contributions, insightCopy } from './profile-insights'
import { ResultIntro } from './result-intro'
import { type ReadingTab, useReadingNavigation } from './synthesis-navigation'
import { SynthesisTraitChapter, SynthesisTraits } from './synthesis-traits'
import { TraitReview, type TraitReviewProps } from './trait-review'
import './synthesis-profile.css'

const ReadingLibrary = dynamic(() => import('./reading-library').then((m) => m.ReadingLibrary), {
  loading: () => <div aria-busy="true">…</div>,
})

const ExperienceChapter = dynamic(() => import('./experience-chapter').then((m) => m.ExperienceChapter), {
  loading: () => <div aria-busy="true">…</div>,
})

type Props = TraitReviewProps & {
  children: ReactNode
  work: ReactNode
  together: ReactNode
  cover?: ReactNode
  changes?: ReactNode
  guest?: boolean
}

function Row({ to, children, hint }: { to: string; children: ReactNode; hint?: string }) {
  return (
    <a className="synthesis-row" href={'#' + to} data-print-hide="">
      <span>{children}{hint && <small className="hz-note">{hint}</small>}</span>
      <LuChevronRight aria-hidden />
    </a>
  )
}

function Scene({ insight, onAxis }: { insight: ProfileInsight; onAxis: (code: PersonalityTypeCode) => void }) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const ru = lang === 'ru'
  const { id, basis } = insight
  const scene = insightCopy[lang][id]
  const conversation = insightConversation(lang, id)
  const action = experiments[lang][id]
  const [index, setIndex] = useState(0)
  const chapters = [
    {
      title: ru ? 'Что легко упустить' : 'What’s easy to miss',
      content: (
        <>
          <p>{conversation.reading}</p>
          <p>{action.effort}</p>
          <blockquote className="hz-quote">{conversation.check}</blockquote>
        </>
      ),
    },
    {
      title: ru ? 'Что попробовать' : 'What to try',
      content: (
        <>
          <p>{action.skill}</p>
          <blockquote className="hz-quote">{conversation.phrase}</blockquote>
          <a className="hz-link" href="#my-instruction">
            {ru ? 'Инструкция ко мне' : 'A guide to me'} <LuArrowRight aria-hidden />
          </a>
        </>
      ),
    },
    {
      title: ru ? 'Откуда эта мысль' : 'Where this comes from',
      content: (
        <>
          {basis.map(({ code, fact }) => (
            <div key={code}>
              <p>{contributions[lang][code]}</p>
              <a className="hz-link" href="#quiz-result-radar" onClick={() => onAxis(code)}>
                {formatArchetypeName(getPersonalityType(code), ru)} · {code} ·{' '}
                {formatProfilePercent(fact!.score!, lang)} · {ru ? 'ответов' : 'answers'} {fact?.answered}{' '}
                <LuArrowRight aria-hidden />
              </a>
            </div>
          ))}
        </>
      ),
    },
  ]
  return (
    <article className="synthesis-text" id={'scene-' + id} tabIndex={-1}>
      <p className="hz-kicker">{ru ? 'Возможное сочетание' : 'A possible combination'}</p>
      <h2 className="hz-chapter">{scene.title}</h2>
      <p>{scene.story}</p>
      {insight.tentative && (
        <p className="hz-note">
          {tentativeInsightNote(insight, lang)}
        </p>
      )}
      {chapters.map(({ title, content }, i) => (
        <section key={title}>
          <h3>
            <button
              type="button"
              className="synthesis-row"
              aria-expanded={i === index}
              aria-controls={'chapter-' + id + i}
              onClick={(e) => {
                setIndex(i === index ? -1 : i)
                const button = e.currentTarget
                requestAnimationFrame(() => button.scrollIntoView?.({ block: 'nearest' }))
              }}
            >
              {title}
              <LuChevronRight aria-hidden />
            </button>
          </h3>
          <div id={'chapter-' + id + i} className="synthesis-text" hidden={index !== i}>{content}</div>
        </section>
      ))}
    </article>
  )
}

const tabs: ReadingTab[] = ['portrait', 'situations', 'charts', 'guide']
export function SynthesisProfile(props: Props) {
  // Закладки, раскрытые блоки и поля привязаны к одному результату, включая смену владельца.
  const key = JSON.stringify([
    props.userId,
    props.guest,
    useLocale(),
    props.instruction?.source,
    props.instruction?.methodology?.calculatedAt,
    props.charts.scores,
    props.charts.relevantCounts,
    props.confidence,
  ])
  return <ReadingProfile key={key} {...props} />
}

function ReadingProfile({ children, work, together, changes, cover, guest = false, ...props }: Props) {
  const { root, click, go, destination, portraitId, id, tab } = useReadingNavigation()
  const locale = useLocale()
  const ru = locale === 'ru'
  const lang = ru ? 'ru' : 'en'
  const t = useTranslations('quiz')
  const profile = useTranslations('profilePage')
  const { leaders, charts, instruction, confidence } = props
  const cumulative = instruction?.source === 'cumulative'
  const basis = buildGuideProfile(makeGuideInput({
    source: instruction?.source ?? 'session',
    date: instruction?.methodology?.calculatedAt ?? null,
    scores: charts.scores ?? {},
    relevantCounts: charts.relevantCounts,
    confidence,
    bankVersion: instruction?.methodology?.bankVersion ?? QUESTION_BANK_VERSION,
    scoringVersion: instruction?.methodology?.scoringVersion ?? SCORING_VERSION,
  }))
  const insights = buildProfileInsights(basis)
  const first = insights[0]
  const leader = leaders[0]
  const labels = ru ? ['Портрет', 'Ситуации', 'Графики', 'Близким'] : ['Portrait', 'Situations', 'Charts', 'For others']
  const code = charts.scores && CHARACTER_CODES.find((key) => portraitId === 'trait-' + key)
  const scene = insights.find((item) => id === 'scene-' + item.id)
  const detail = id === 'full-report' || id.startsWith('report-') && id !== 'report-hexagram'
  const change = !!changes && ['profile-changes', 'profile-change-summary'].includes(id)
  const story = id === 'result-story' || id === 'result-practice'
  const chapter = charts.scores && topics.find((topic) => portraitId === 'reading-' + topic.id)
  const library = charts.scores && portraitId === 'reading-library'
  const model = buildPersonalBook(charts.scores ?? {}, charts.relevantCounts, confidence)
  const portrait = tab === 'portrait' && !library && !chapter && !code && !detail && !change
  const openTrait = (key: PersonalityTypeCode) => go('trait-' + key)
  const back = (to: string, title: string) => (
    <a href={'#' + to} className="hz-link synthesis-back" data-resume="">
      <LuArrowLeft aria-hidden />
      {title}
    </a>
  )
  const toPortrait = back('profile-summary', ru ? 'К портрету' : 'Back to portrait')
  const toSituations = back('situations', ru ? 'Все ситуации' : 'All situations')
  const nextTab = (from: ReadingTab) => {
    const index = tabs.indexOf(from)
    const next = (index + 1) % tabs.length
    const to = ['profile-summary', 'situations', 'charts', 'guide-card'][next]
    const hints = ru
      ? [
        'Вернитесь к радару и своим отметкам.',
        'Посмотрите, как ваши черты могут проявиться в обычный день.',
        'Посмотрите, на каких ответах основан портрет.',
        'Соберите короткую карточку или прочтите инструкцию целиком.',
      ]
      : [
        'Return to the radar and your notes.',
        'See how your traits might show up in everyday life.',
        'Explore the scores behind your portrait.',
        'Make a short card or read your full guide.',
      ]
    return (
      <div data-print-hide="" data-horizon="auto" className="book-next">
        <p className="hz-kicker">{ru ? 'Вкладка ' : 'Tab '}{index + 1} / {tabs.length} · {labels[index]}</p>
        <p className="hz-copy">{hints[next]}</p>
        <a className="hz-button" href={'#' + to}>
          {ru ? 'Перейти на вкладку «' + labels[next] + '»' : 'Go to the ' + labels[next] + ' tab'}{' '}
          <LuArrowRight aria-hidden />
        </a>
        {index === 0 && (
          <p className="hz-note">
            {ru
              ? 'Между четырьмя вкладками можно переключаться в меню внизу экрана.'
              : 'Use the four tabs at the bottom of the screen to move between sections at any time.'}
          </p>
        )}
      </div>
    )
  }
  const headline = first && insightCopy[lang][first.id].story
  return (
    <PortraitBook page={portraitId}>
      <div className="synthesis" ref={root} onClick={click}>
        <div hidden={!portrait} data-reading-panel="" data-horizon="auto">
          {cover ?? (
            <div className="synthesis-cover" data-cover="solo">
              <div className="hz-wrap">
                <h1 className="hz-chapter" id="profile-summary" tabIndex={-1}>
                  {cumulative ? profile('title') : t('results.title')}
                </h1>
              </div>
            </div>
          )}
          <div className="hz-wrap synthesis-overview">
            {charts.scores && <CharacterPortrait {...props} onTrait={openTrait} />}
            {charts.scores && <BookOverview model={model} />}
            {charts.scores && <SynthesisTraits {...props} onTrait={openTrait} />}
            <div>
              {charts.scores && <BeyondCharacter {...props} />}
              {headline && <p className="synthesis-lead">{headline}</p>}
              {first?.tentative && (
                <p className="hz-note">
                  {ru
                    ? 'Предварительное сочетание. По некоторым шкалам пока мало ответов.'
                    : 'Tentative combination. Some scales have few answers.'}
                </p>
              )}
              <div className="hz-row">
                {first
                  ? (
                    <a href={'#scene-' + first.id} className="hz-link">
                      {ru ? 'Как это проявляется' : 'How this shows up'} <LuArrowRight aria-hidden />
                    </a>
                  )
                  : null}
                {!charts.scores && (
                  <a href="#quiz-result-radar" className="hz-link">{ru ? 'К графикам' : 'View charts'}</a>
                )}
              </div>
              <ResultIntro
                key={guest ? 'guest' : 'owner:' + props.userId}
                lang={lang}
                owner={props.userId}
                guest={guest}
              />
            </div>
            <div className="synthesis-links">
              <PersonalNotes />
              {changes && (
                <Row to="profile-changes" hint={ru ? 'После последнего прохождения' : 'Since your last round'}>
                  {ru ? 'Что изменилось' : 'What changed'}
                </Row>
              )}
              <Row
                to="full-report"
                hint={charts.scores
                  ? (ru ? 'Все шкалы, пояснения и PDF' : 'All scales, explanations and PDF')
                  : undefined}
              >
                {ru ? 'Полный отчёт' : 'Full report'}
              </Row>
              <Row to="work-with-me">{ru ? 'Как со мной работать' : 'How to work with me'}</Row>
              <Row to="guide-card">{ru ? 'Собрать карточку для близких' : 'Make a card for others'}</Row>
              <Row to="together">{ru ? 'Сравнить профили' : 'Compare profiles'}</Row>
            </div>
            {nextTab('portrait')}
          </div>
        </div>
        <TraitReview
          {...props}
          charts={{ ...charts, radarOpen: true, panelVisible: tab === 'charts' }}
          onRead={(key) => {
            const related = insights.find((item) => item.basis.some((axis) => axis.code === key))
            return (
              <div className="hz-row">
                {charts.scores && !isEverydayScale(key) && CHARACTER_CODES.includes(key) && (
                  <a href={'#trait-' + key} className="hz-link">
                    {traitName(key, ru)} · {ru ? 'Разобрать черту' : 'Explore trait'} <LuArrowRight aria-hidden />
                  </a>
                )}
                {charts.scores
                  && topics.filter((topic) => topic.codes.some((c) => c === key)).map((topic) => (
                    <a key={topic.id} className="hz-link" href={'#reading-' + topic.id}>
                      {ru ? 'Читать главу' : 'Read chapter'} · {topic[lang][0]} <LuArrowRight aria-hidden />
                    </a>
                  ))}
                {related && (
                  <a href={'#scene-' + related.id} className="hz-link">{insightCopy[lang][related.id].title}</a>
                )}
              </div>
            )
          }}
          layout={(parts) => (
            <>
              {library && (
                <div
                  data-horizon="auto"
                  data-reading-panel=""
                  id="reading-library"
                  hidden={tab !== 'portrait'}
                  data-print-hide=""
                  tabIndex={-1}
                  className="ym-hide-content"
                >
                  <div className="hz-wrap synthesis-narrow">
                    {back('book-index', ru ? 'К оглавлению' : 'Back to contents')}
                    <ReadingLibrary model={model} />
                    <PageEnd id="reading-library" />
                    {nextTab('portrait')}
                  </div>
                </div>
              )}
              {chapter && (
                <div
                  hidden={tab !== 'portrait'}
                  data-horizon="auto"
                  data-reading-panel=""
                  data-print-hide=""
                  tabIndex={-1}
                  id={'reading-' + chapter.id}
                >
                  <div className="hz-wrap synthesis-narrow">
                    {back('beyond-character', ru ? 'Кроме характера' : 'Beyond character')}
                    <ExperienceChapter key={chapter.id} theme={chapter.id} charts={charts} confidence={confidence} />
                    <PageEnd id={portraitId} />
                    {nextTab('portrait')}
                  </div>
                </div>
              )}
              {code && (
                <div
                  hidden={tab !== 'portrait'}
                  data-horizon="auto"
                  data-reading-panel=""
                  tabIndex={-1}
                  id={'trait-' + code}
                >
                  <div className="hz-wrap synthesis-narrow">
                    {toPortrait}
                    <SynthesisTraitChapter
                      key={code}
                      {...props}
                      code={code}
                      onRadar={(key) => {
                        parts.onAxis(key)
                        go('quiz-result-radar')
                      }}
                    />
                    <PageEnd id={portraitId} />
                    {nextTab('portrait')}
                  </div>
                </div>
              )}
              <div data-horizon="auto" hidden={tab !== 'situations'} data-reading-panel="" tabIndex={-1}>
                <div
                  className="hz-wrap synthesis-narrow"
                  hidden={!!scene || story || id === 'work-with-me'}
                  id="situations"
                  tabIndex={-1}
                >
                  <h2 className="hz-chapter">{labels[1]}</h2>
                  {insights.map((item) => (
                    <Row
                      key={item.id}
                      to={'scene-' + item.id}
                      hint={item.tentative ? (ru ? 'Предварительно' : 'Tentative') : undefined}
                    >
                      {insightCopy[lang][item.id].title}
                    </Row>
                  ))}
                  {leader
                    ? (
                      <Row
                        to="result-story"
                        hint={ru ? 'Что помогает и что мешает' : 'What helps and what gets in the way'}
                      >
                        {ru ? 'Мои реакции и практика' : 'My reactions and practice'}
                      </Row>
                    )
                    : <p className="hz-note">{t('portionSummary.noTrait')}</p>}
                  <Row to="work-with-me">{ru ? 'Как со мной работать' : 'How to work with me'}</Row>
                </div>
                {insights.map((item) => (
                  <div key={item.id} hidden={scene !== item} className="hz-wrap synthesis-narrow">
                    {toSituations}
                    <Scene insight={item} onAxis={parts.onAxis} />
                  </div>
                ))}
                <div hidden={!story}>
                  <div id="result-story" tabIndex={-1} className="result-story hz-wrap synthesis-narrow">
                    {toSituations}
                    {parts.story}
                  </div>
                  {parts.practice}
                </div>
                <div hidden={id !== 'work-with-me'}>
                  <div className="hz-wrap">{toSituations}</div>
                  {work}
                </div>
                <div className="hz-wrap synthesis-narrow">{nextTab('situations')}</div>
              </div>
              <div data-horizon="auto" hidden={tab !== 'charts'} id="charts" tabIndex={-1} data-reading-panel="">
                <div className="hz-wrap synthesis-narrow">{parts.map}{nextTab('charts')}</div>
              </div>
              <div hidden={tab !== 'guide'} data-reading-panel="" tabIndex={-1}>
                <div hidden={id === 'together'} className="hz-wrap synthesis-guide">
                  <PortraitCard />
                  {parts.guide}
                  {nextTab('guide')}
                </div>
                <div id="together" tabIndex={-1} hidden={id !== 'together'}>{together}</div>
              </div>
            </>
          )}
        />
        {changes && (
          <div
            hidden={!change}
            id="profile-changes"
            tabIndex={-1}
            className="hz-wrap synthesis-narrow"
            data-reading-panel=""
          >
            {toPortrait}
            {changes}
          </div>
        )}
        <div id="full-report" hidden={!detail} data-reading-panel="" tabIndex={-1}>
          <div className="hz-wrap" data-horizon="auto">
            {toPortrait}
            <p className="hz-note">{t(cumulative ? 'portionSummary.profileCaveat' : 'portionSummary.traitCaveat')}</p>
          </div>
          {children}
        </div>
        <nav
          className="synthesis-nav"
          data-horizon="auto"
          data-print-hide=""
          aria-label={ru ? 'Разделы профиля' : 'Profile sections'}
        >
          {tabs.map((key, i) => (
            <a
              key={key}
              href={'#' + destination(key)}
              aria-current={key === tab ? 'page' : undefined}
              data-resume={key === tab ? undefined : ''}
            >
              {labels[i]}
            </a>
          ))}
        </nav>
      </div>
    </PortraitBook>
  )
}
