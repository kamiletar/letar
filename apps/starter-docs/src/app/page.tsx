import Link from 'next/link'

import { codexLessonsPath } from './_codex-lessons'
import { planningPath } from './_codex-planning'
import { CodexPrompt } from './_components/codex-prompt'
import { docs, quickstartPath, starterVersion } from './_content'

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div>
            <p className="release">
              <span aria-hidden="true" /> Letar Starter {starterVersion} в npm · стабильный канал
            </p>
            <h1>
              Ведите несколько проектов <em>с ИИ</em>
            </h1>
            <p className="hero-description">
              Поручайте агентам работу в разных репозиториях. У проектов общая структура и команды, а у каждого
              изменения свой diff и превью. Вы решаете, что принять и что доработать.
            </p>
            <div className="hero-actions">
              <a className="button" href="#start-with-codex">
                Начать с Codex <span aria-hidden="true">↓</span>
              </a>
              <Link href={quickstartPath}>Установить вручную</Link>
            </div>
          </div>
          <div className="project-preview">
            <h2>Пример параллельной работы</h2>
            <dl>
              <div>
                <dt>Каталог</dt>
                <dd>Агент обновил главную. Вы посмотрели превью и приняли правку.</dd>
              </div>
              <div>
                <dt>Запись на консультацию</dt>
                <dd>Агент изменил страницу записи. Вы попросили уточнить условия в этой ветке.</dd>
              </div>
            </dl>
          </div>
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
          <Link href="/docs/vps">Открыть руководство по выпуску на VPS</Link>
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
        <div className="guide-grid">
          {docs.map((doc) => (
            <Link href={`/docs/${doc.slug}`} className="guide-card" key={doc.slug}>
              <h3>{doc.label}</h3>
              <p>{doc.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
