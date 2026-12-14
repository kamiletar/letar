import { codexLessonsMarkdownPath, codexLessonsPath } from './_codex-lessons'
import { planningMarkdownPath, planningPath } from './_codex-planning'
import {
  createStableApp,
  docs,
  quickstartMarkdownPath,
  quickstartPath,
  runCommand,
  siteOrigin,
  starterVersion,
} from './_content'

export const defaultPreviewUrl = 'http://localhost:3000'
export const runtimeRequirements = 'Node.js 24 от 24.22.1 и Bun 1.4.4 или 1.4.5'

export const preparePlatforms = [
  { name: 'Windows', anchor: 'windows' },
  { name: 'macOS', anchor: 'macos' },
  { name: 'Ubuntu', anchor: 'linux' },
] as const

export const toolChecks = [
  { label: 'Версия Node.js', command: 'node -v', expected: 'Подойдёт Node.js 24 начиная с v24.22.1.' },
  {
    label: 'Версия npx',
    command: 'npx -v',
    expected: 'Должен появиться номер версии. npx устанавливается вместе с npm.',
  },
  { label: 'Версия Bun', command: 'bun --version', expected: 'Ожидается 1.4.4 или 1.4.5.' },
] as const

export const firstPagePath = 'apps/web/src/app/page.tsx'
export const ownHeading = 'Моя коллекция'

export const codexSetup =
  'Откройте в Codex пустую рабочую папку и отправьте задание одним сообщением. Если проект уже создан, откройте его папку.'
export const previewLifetime =
  'Держите сервер в отдельном локальном терминале. Если Codex запускает его в процессе, который закрывается вместе с заданием, возьмите из ответа команду с фактическим портом и запустите её из папки проекта в своём терминале. Оставьте терминал открытым. Для остановки нажмите Ctrl+C.'

export const manualQuickstart = [
  {
    title: 'Создайте проект из npm',
    description:
      `Понадобятся ${runtimeRequirements}. В PowerShell или Bash откройте родительскую папку. Установщик создаст в ней my-app и поставит зависимости. Команда ставит версию ${starterVersion} из стабильного канала latest с навыками для Codex и Claude Code.`,
    command: createStableApp,
  },
  {
    title: 'Запустите проект',
    description: 'Чистое приложение Next.js и Chakra UI запускается локально без Docker и PostgreSQL.',
    command: `cd my-app\n${runCommand}`,
  },
] as const

const firstEdit = {
  file: firstPagePath,
  text: 'Готово к первой задаче',
  dev: 'bun run dev --port=3001 --hostname=127.0.0.1',
  check: 'bun run check',
}

export const codexPrompt = [
  'Помоги мне начать с Letar Starter. Выполни действия в текущем чате и доведи меня до первой правки и проверенного локального превью.',
  `Публичная инструкция — ${siteOrigin}${quickstartMarkdownPath}. Если ссылка недоступна, используй шаги ниже. Для нового проекта используй версию ${starterVersion} из стабильного канала latest. Если я уже создал проект, продолжи в его установленной версии.`,
  [
    `Проверь текущую папку, Node.js, Bun, Git и npx. Для этой задачи нужны ${runtimeRequirements}. При несовпадении используй доступный менеджер версий. Если менеджера версий нет или программа не установлена, дай ссылку для моей ОС: ${
      preparePlatforms.map(({ name, anchor }) => `${name} — ${siteOrigin}${quickstartPath}#${anchor}`).join('; ')
    }. Если сеть недоступна, используй уже распознанный локальный проект или сообщи, какой запрос не прошёл и с какого шага продолжить после восстановления доступа.`,
    `В пустой рабочей папке вне чужого Git-репозитория выполни ${createStableApp}. Дальше работай из my-app. При повторе найди проект по .letar/starter.json и package.json. При прерванной установке восстанавливай зависимости через bun install только в распознанном проекте. Если папка занята чужими файлами или каркас неполный, сохрани её и выбери свободный путь для нового проекта.`,
    `Прочитай AGENTS.md и указанные в нём инструкции. Используй уже запущенное превью этого проекта или выполни ${firstEdit.dev} в сохраняющемся терминале. Если порт занят чужим процессом, выбери следующий свободный и используй его во всех проверках. Проверь главную по HTTP. После первого ответа Next.js прочитай инструкции приложения, если они есть. Первый запуск может создать или обновить apps/web/AGENTS.md. В свежем проекте зафиксируй чистый исходный каркас локальным коммитом после этого запуска. Перед git init проверь, что проект не внутри другого репозитория. При отсутствии Git-имени используй локальную идентичность только для этого коммита. Для существующего проекта сохрани историю и чужие изменения. Если исходного коммита ещё нет и в дереве уже есть правки, сравни со снимком исходного файла и укажи отсутствие SHA.`,
    `Заведи или продолжи одну учебную задачу по правилам проекта. Критерий приёмки — под заголовком на локальном превью виден абзац «${firstEdit.text}». В ${firstEdit.file} добавь под заголовком абзац «${firstEdit.text}», сохранив заголовок. Если абзац уже есть, перейди к проверкам. Оставь эту правку в рабочем дереве для моего просмотра.`,
    `Выполни ${firstEdit.check} и проверь код выхода. Если Nx завершился ошибкой SQLite или демона, повтори с NX_DAEMON=false в синтаксисе своей оболочки. Запроси превью заново и проверь HTTP 200 и текст абзаца. Посмотри git status и diff после запроса. Для свежего проекта с исходным коммитом ожидаются ${firstEdit.file} и файл этой задачи. По итогам проверки переведи задачу на приёмку по правилам проекта.`,
    'Для постоянного превью используй доступный независимый терминал пользователя, который останется открытым после задания, и проверь страницу с правкой через HTTP в этом режиме. Сервер держи только на loopback. На локальном Windows, если доступен интерактивный рабочий стол и клиент умеет открыть отдельный терминал, можно запустить видимый cmd.exe через PowerShell Start-Process с рабочей папкой проекта и аргументами /k и точной командой bun run dev. Используй свободный порт, если первый сервер ещё работает. В остальных случаях сообщи, как открыть отдельный терминал, и дай готовую команду с фактическим портом. Не обещай, что превью сохранится, если процесс принадлежит сессии Codex или срок работы неизвестен. Объясни, что Ctrl+C останавливает сервер. Для удалённой среды укажи рабочий проброс порта, если он доступен, или команду локального запуска.',
    `Верни путь проекта, исходный Git SHA или способ сравнения, diff, результат проверки и адрес превью. Дай команду повторного запуска из папки проекта с фактическим портом. Объясни, зачем нужны AGENTS.md и проверка. Предложи открыть новый чат Codex из папки проекта и выбрать следующее задание на ${siteOrigin}${codexLessonsPath} или обсудить свою идею по ${siteOrigin}${planningPath}.`,
  ].map((step, index) => `${index + 1}. ${step}`).join('\n\n'),
].join('\n\n')

export const quickstartMarkdown = [
  '# Быстрый старт Letar Starter',
  '## Подготовьте компьютер',
  `Откройте инструкцию для своей системы: ${
    preparePlatforms.map(({ name, anchor }) => `[${name}](${siteOrigin}${quickstartPath}#${anchor})`).join(', ')
  }.`,
  `Из [папки проектов](${siteOrigin}${quickstartPath}#prepare) выполните команды по одной. После установки откройте терминал заново.`,
  ...toolChecks.map(({ command, expected }) => `\`\`\`sh\n${command}\n\`\`\`\n\n${expected}`),
  `Если терминал не нашёл команду, вернитесь к установке для своей ОС и повторите [проверку инструментов](${siteOrigin}${quickstartPath}#tools-check).`,
  'Установщик добавит Nx в проект. Для первой страницы достаточно Node.js и Bun.',

  ...manualQuickstart.map(({ title, description, command }) =>
    `## ${title}\n\n${description}\n\n\`\`\`sh\n${command}\n\`\`\``
  ),
  `Откройте [главную страницу](${defaultPreviewUrl}) и проверьте заголовок my-app.`,
  '## Измените первую страницу самостоятельно',
  `В редакторе откройте \`${firstPagePath}\` и замените «my-app» внутри \`Heading\` на «${ownHeading}». Сохраните файл и обновите страницу по адресу из терминала.`,
  `Остановите сервер через Ctrl+C и снова выполните \`${runCommand}\` из папки my-app. Чтобы отменить правку, верните прежний заголовок.`,
  '## Начать с Codex',
  codexSetup,
  `\`\`\`text\n${codexPrompt}\n\`\`\``,
  `## Как оставить превью открытым\n\n${previewLifetime}`,
  `[Следующие задания для Codex в Markdown](${siteOrigin}${codexLessonsMarkdownPath})`,
  `[От идеи до первой задачи в Markdown](${siteOrigin}${planningMarkdownPath})`,
  `[Учебная библиотека игр](${siteOrigin}/docs/game-example#demo)`,
  `[Все руководства](${siteOrigin}/docs)`,
].join('\n\n') + '\n'

export const llmsIndex = [
  '# Letar Starter',
  '> Русскоязычная документация для проектов на Next.js, Chakra UI, Nx и Bun.',
  `- [Быстрый старт в Markdown](${siteOrigin}${quickstartMarkdownPath}): проверка Node.js и Bun, установка из npm, первая правка и задание для Codex.`,
  `- [Задания для Codex в Markdown](${siteOrigin}${codexLessonsMarkdownPath}): стиль, форма и список записей.`,
  `- [От идеи до первой задачи в Markdown](${siteOrigin}${planningMarkdownPath}): обсуждение и ведение дорожной карты.`,
  ...docs.map(({ slug, label, description }) => `- [${label}](${siteOrigin}/docs/${slug}): ${description}`),
].join('\n\n') + '\n'
