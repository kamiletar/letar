import { CodeBlock } from './code-block'

const nodeDownload = 'https://nodejs.org/en/download'
const bunInstall = 'https://bun.sh/docs/installation'

export function PrepareGuide() {
  return (
    <section aria-labelledby="prepare">
      <h2 id="prepare">Шаг 0. Подготовьте компьютер</h2>
      <p>
        В терминале вы вводите команды и запускаете программы. Создайте пустую папку для проектов вне других
        Git-репозиториев и откройте её в терминале. Установка программ и первый запуск установщика требуют интернета.
      </p>
      <p>
        <a href="#create">Node.js и Bun уже установлены? Перейдите к созданию проекта.</a>
      </p>
      <ul>
        <li>
          <a href="#windows">Windows</a>
        </li>
        <li>
          <a href="#macos">macOS</a>
        </li>
        <li>
          <a href="#linux">Linux</a>
        </li>
      </ul>
      <h3 id="windows">Windows</h3>
      <p>
        Откройте PowerShell. Установите <a href={nodeDownload}>Node.js с npm</a> и{' '}
        <a href={bunInstall}>Bun для Windows</a>.
      </p>
      <p>
        <a href="#tools-check">Проверить инструменты</a>
      </p>
      <h3 id="macos">macOS</h3>
      <p>
        Откройте «Терминал». Установите <a href={nodeDownload}>Node.js с npm</a> и{' '}
        <a href={bunInstall}>Bun для macOS</a>.
      </p>
      <p>
        <a href="#tools-check">Проверить инструменты</a>
      </p>
      <h3 id="linux">Linux</h3>
      <p>
        Откройте терминал. Установите <a href={nodeDownload}>Node.js с npm</a> и <a href={bunInstall}>Bun для Linux</a>.
      </p>
      <p>
        <a href="#tools-check">Проверить инструменты</a>
      </p>
      <h3 id="tools-check">Проверьте инструменты</h3>
      <p>Откройте терминал заново и выполните команды по одной.</p>
      <CodeBlock label="Версия Node.js" code="node -v" />
      <p>Подойдёт Node.js 24 начиная с v24.22.1.</p>
      <CodeBlock label="Версия npx" code="npx -v" />
      <p>Должен появиться номер версии. npx устанавливается вместе с npm.</p>
      <CodeBlock label="Версия Bun" code="bun --version" />
      <p>
        Ожидается 1.4.4 или 1.4.5. Если терминал не нашёл команду, вернитесь к установке для своей ОС и снова откройте
        терминал.
      </p>
      <p>
        Установщик добавит Nx в проект. Для первой страницы достаточно Node.js и Bun. Git пригодится, когда вы будете
        сравнивать правку с исходным кодом.
      </p>
      <p>
        <a href="#create">Перейти к созданию проекта</a>
      </p>
    </section>
  )
}
