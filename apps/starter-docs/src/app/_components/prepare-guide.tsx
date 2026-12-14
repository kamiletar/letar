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
        На <a href={nodeDownload}>странице Node.js</a>{' '}
        выберите установщик Windows для Node.js 24 версии 24.22.1 или выше в этой ветке. Оставьте компонент npm
        включённым. Затем на <a href={bunInstall}>странице Bun</a>{' '}
        выберите Windows и установите Bun 1.4.4 или 1.4.5. Если школьный компьютер запрашивает права администратора,
        обратитесь к его владельцу.
      </p>
      <p>
        Закройте PowerShell и откройте его заново из папки проектов. Если Bun не найден, проверьте
        <code>{' Get-Command bun'}</code> и повторите проверку после установки. Если PowerShell блокирует
        <code>{' npx.ps1'}</code>, используйте <code>npx.cmd</code> вместо <code>npx</code>{' '}
        и сохраняйте остальные аргументы.
      </p>
      <p>
        <a href="#tools-check">Проверить инструменты</a>
      </p>
      <h3 id="macos">macOS</h3>
      <p>
        Через Spotlight откройте «Терминал». В меню Apple → «Об этом Mac» проверьте, какой у вас процессор. На{' '}
        <a href={nodeDownload}>странице Node.js</a>{' '}
        выберите установщик macOS для Apple Silicon или Intel, с npm и Node.js 24 версии 24.22.1 или выше в этой ветке.
      </p>
      <p>
        Установите Bun 1.4.4 или 1.4.5 по{' '}
        <a href={bunInstall}>инструкции для macOS</a>. Если команда не найдена, снова откройте окно терминала и
        проверьте <code>command -v bun</code>. Перейдите в свою папку проектов. Путь с пробелами заключите в кавычки.
      </p>
      <CodeBlock label="Пример папки проектов" code={'cd "$HOME/My Projects"'} />
      <p>
        <a href="#tools-check">Проверить инструменты</a>
      </p>
      <h3 id="linux">Linux</h3>
      <p>
        В Ubuntu 24.04 откройте «Терминал». На <a href={nodeDownload}>странице Node.js</a>{' '}
        выберите установку для Linux с npm и ветку 24. Проверьте <code>node -v</code>{' '}
        перед установкой Bun. Версия 24.14.0 старее необходимой 24.22.1, даже если системный менеджер считает её
        актуальной.
      </p>
      <p>
        Проверьте наличие <code>unzip</code> и установите Bun 1.4.4 или 1.4.5 по
        <a href={bunInstall}>{' инструкции для Linux'}</a>. Если команда не найдена, снова откройте терминал и проверьте
        {' '}
        <code>command -v bun</code>. Работайте в папке внутри домашнего каталога и запускайте установщик проекта от
        своего пользователя.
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
