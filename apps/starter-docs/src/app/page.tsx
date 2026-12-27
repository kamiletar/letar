import type { Metadata } from 'next'
import Link from 'next/link'

import { codexLessonsPath } from './_codex-lessons'
import { planningPath } from './_codex-planning'
import { CodexPrompt } from './_components/codex-prompt'
import { GamePreview } from './_components/game-preview'
import { GuideGroups } from './_components/guide-groups'
import { quickstartPath } from './_content'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div>
            <h1>Твоё первое окружение для веб-разработки</h1>
            <p className="hero-note">Архитектура продумана за тебя</p>
            <p className="hero-description">
              Letar Starter создаёт на твоём компьютере заготовку веб-приложения с первой страницей и командами
              проверки. Работает на Windows, macOS и Linux. Можно начать самостоятельно или с Codex.
            </p>
            <div className="hero-actions">
              <Link className="button" href={`${quickstartPath}#prepare`}>Создать первый сайт</Link>
              <Link href="/docs/game-example#demo">Посмотреть библиотеку игр</Link>
            </div>
          </div>
          <GamePreview compact />
        </div>
      </section>
      <section className="shell codex-start" aria-labelledby="start-with-codex">
        <div>
          <h2 id="start-with-codex">Начать с Codex</h2>
          <p>
            Codex установит стартер из npm, сделает первую правку и проверит её на локальном превью. Вы получите ссылку,
            diff и объяснение, как продолжить работу.
          </p>
          <p>
            <Link href={planningPath}>Есть идея проекта? Обсудить её с Codex</Link>
          </p>
          <p>
            <Link href={codexLessonsPath}>Проект уже запущен? Выбрать следующее задание</Link>
          </p>
        </div>
        <CodexPrompt />
      </section>
      <section className="shell starter-paths" aria-label="Сценарии использования">
        <div>
          <h2>Создайте свой проект</h2>
          <p>Чистое приложение Next.js и Chakra UI запускается локально. В репозитории уже есть правила для агентов.</p>
          <Link href={`${quickstartPath}#prepare`}>Создать первый сайт</Link>
        </div>
        <div>
          <h2>Передайте готовое приложение</h2>
          <p>
            Передайте код, базу и файлы вместе с инструкцией запуска на VPS клиента. Проведите репетицию и примите
            результат до переключения рабочего домена.
          </p>
          <Link href="/docs/handoff">Открыть руководство по передаче</Link>
        </div>
      </section>
      <section className="shell home-guides" aria-labelledby="guides">
        <h2 id="guides">Документация</h2>
        <GuideGroups heading="h3" />
      </section>
    </>
  )
}
