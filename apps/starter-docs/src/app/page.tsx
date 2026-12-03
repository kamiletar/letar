import Link from 'next/link'

import { CodeBlock } from './_components/code-block'
import { docs, setupCommands } from './_content'

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div>
            <p className="release">
              <span aria-hidden="true" /> 0.2.0 · Локальная сборка
            </p>
            <h1>
              Ваш первый<br />проект на <em>Letar.</em>
            </h1>
            <p className="hero-description">
              Самостоятельный Nx-проект с библиотекой игр, авторизацией и базой данных. Запустите пример и меняйте его
              под свои задачи.
            </p>
            <Link className="button" href="/docs/quickstart">
              Быстрый старт <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="hero-terminal">
            <CodeBlock label="Терминал · my-games" code={setupCommands} />
            <p>Команды выполняются в созданном проекте.</p>
          </div>
        </div>
      </section>
      <section className="shell home-guides" aria-labelledby="guides">
        <h2 id="guides">Документация</h2>
        <div className="guide-grid">
          {docs.map((doc) => (
            <Link href={`/docs/${doc.slug}`} className="guide-card" key={doc.slug}>
              <span className="guide-arrow" aria-hidden="true">↗</span>
              <h3>{doc.label}</h3>
              <p>{doc.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
