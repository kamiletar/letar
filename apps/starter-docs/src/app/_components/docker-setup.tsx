import Link from 'next/link'

import { CodeBlock } from './code-block'

export function DockerSetup() {
  return (
    <section aria-labelledby="docker">
      <h2 id="docker">Подготовьте Docker</h2>
      <p>
        Сначала установите Node.js и Bun по <Link href="/docs/quickstart#prepare">инструкции для своей ОС</Link>.
      </p>
      <ul>
        <li>
          Windows. Установите{' '}
          <a href="https://docs.docker.com/desktop/setup/install/windows-install/">Docker Desktop</a>{' '}
          с WSL 2 и запустите его.
        </li>
        <li>
          macOS. Выберите <a href="https://docs.docker.com/desktop/setup/install/mac-install/">Docker Desktop</a>{' '}
          для Apple Silicon или Intel и запустите приложение.
        </li>
        <li>
          Linux. Установите <a href="https://docs.docker.com/engine/install/">Docker Engine</a>{' '}
          для своего дистрибутива и <a href="https://docs.docker.com/compose/install/linux/">плагин Compose</a>.
        </li>
      </ul>
      <CodeBlock label="Проверка Compose" code="docker compose version" />
      <p>Должна появиться версия Compose. Если команда отсутствует, вернитесь к установке для своей ОС.</p>
      <CodeBlock label="Проверка движка Docker" code="docker info" />
      <p>
        Если Compose найден, а Docker не отвечает, откройте Docker Desktop или проверьте запуск службы и доступ к ней.
        Когда обе команды работают, можно создавать библиотеку. PostgreSQL запустится в контейнере. Первая загрузка
        образа требует интернета.
      </p>
      <p>
        Если установить Docker пока нельзя, <Link href="/docs/quickstart#create">создайте простой сайт</Link>.
      </p>
    </section>
  )
}
