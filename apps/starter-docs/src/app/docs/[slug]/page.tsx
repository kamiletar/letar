import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { codexLessonsPath } from '@/app/_codex-lessons'
import { planningPath } from '@/app/_codex-planning'
import { AgentsGuide } from '@/app/_components/agents-guide'
import { CodeBlock } from '@/app/_components/code-block'
import { CodexLessons } from '@/app/_components/codex-lessons'
import { CodexPlanning } from '@/app/_components/codex-planning'
import { CodexPrompt } from '@/app/_components/codex-prompt'
import { DockerSetup } from '@/app/_components/docker-setup'
import { GamePreview } from '@/app/_components/game-preview'
import { GuideNavigation } from '@/app/_components/guide-navigation'
import { HandoffGuide } from '@/app/_components/handoff-guide'
import { PrepareGuide } from '@/app/_components/prepare-guide'
import { VpsGuide } from '@/app/_components/vps-guide'
import {
  createGames,
  docs,
  getNextGuide,
  quickstartMarkdownPath,
  quickstartPath,
  runCommand,
  setupGames,
  starterVersion,
  updateStarter,
  updateStarterFallback,
  verificationCommands,
} from '@/app/_content'
import { defaultPreviewUrl, firstPagePath, manualQuickstart, ownHeading, previewLifetime } from '@/app/_quickstart'

function Quickstart() {
  return (
    <>
      <p>
        <a href={quickstartMarkdownPath}>Открыть инструкцию в Markdown</a>
      </p>
      <PrepareGuide />
      {manualQuickstart.map(({ title, description, command }, index) => (
        <section key={title} id={index === 0 ? 'create' : undefined}>
          <h2>{title}</h2>
          <p>{description}</p>
          <CodeBlock label="Терминал" code={command} />
        </section>
      ))}
      <p>
        Откройте <a href={defaultPreviewUrl}>главную страницу</a> и проверьте заголовок <code>my-app</code>.
      </p>
      <section aria-labelledby="manual-edit">
        <h2 id="manual-edit">Измените первую страницу самостоятельно</h2>
        <ol>
          <li>
            Откройте адрес, напечатанный терминалом. Обычно это{' '}
            <a href={defaultPreviewUrl}>{defaultPreviewUrl}</a>. Если порт 3000 занят, используйте фактический адрес из
            вывода. На странице появится заголовок{' '}
            <code>my-app</code>. Для этой правки достаточно открытой главной страницы.
          </li>
          <li>
            В редакторе откройте <code>{firstPagePath}</code>. Внутри <code>Heading</code>{' '}
            замените текст «my-app» на «{ownHeading}», сохранив окружающие теги. Сохраните файл и обновите страницу.
          </li>
          <li>
            Остановите сервер в терминале через Ctrl+C. Из той же папки <code>my-app</code>{' '}
            снова запустите сервер. Если хотите отменить правку, верните прежний заголовок в редакторе и сохраните файл.
          </li>
        </ol>
        <CodeBlock label="Повторный запуск из my-app" code={runCommand} />
      </section>
      <h2 id="first-task">Начать с Codex</h2>
      <CodexPrompt />
      <h2>Как оставить превью открытым</h2>
      <p>{previewLifetime}</p>
      <p>
        <Link href={planningPath}>Обсудить идею проекта и спланировать работу</Link>
      </p>
      <p>
        <Link href={codexLessonsPath}>Выбрать следующее задание для Codex</Link>
      </p>
      <h2>Настройте вход</h2>
      <p>
        В новом проекте можно войти по коду или ссылке из письма. Для отправки писем настройте PostgreSQL и SMTP по{' '}
        <code>apps/web/AUTH.md</code>. При создании проекта <code>--auth hub</code> подключает Ключницу, а{' '}
        <code>--auth none</code> создаёт приложение без входа.
      </p>
      <Link href="/docs/agents" className="guide-card">
        <h3>Навыки и командная работа</h3>
        <p>Выберите проект, добавьте приложение или библиотеку и завершите сессию с проверками и Git SHA.</p>
      </Link>
      <h2 id="games">Пример с базой данных</h2>
      <p>
        Учебная библиотека игр показывает PostgreSQL, авторизацию, формы и роли.
      </p>
      <Link href="/docs/vps" className="guide-card">
        <h3>Превью и выпуск на VPS</h3>
        <p>Откройте проект через SSH и подтвердите выпуск на своём домене.</p>
      </Link>
    </>
  )
}

function Games() {
  return (
    <>
      <GamePreview />
      <DockerSetup />
      <h2>Создайте учебный проект</h2>
      <p>
        Проверьте{' '}
        <Link href="#docker">Docker и Compose</Link>. Если это ваш первый проект, откройте пустую папку для проектов.
        Если вы уже запустили <code>my-app</code>, остановите его через Ctrl+C и выполните
        <code>{' cd ..'}</code> из папки проекта. <code>my-games</code> появится рядом с <code>my-app</code>.
      </p>
      <CodeBlock label="Терминал · родительская папка" code={createGames} />
      <p>
        Подготовка создаёт{' '}
        <code>.env.local</code>, запускает PostgreSQL и загружает учебные данные. При повторном запуске существующего
        проекта сначала откройте его папку и выполните <code>bun run dev</code>.
      </p>
      <CodeBlock label="Терминал · запуск библиотеки" code={setupGames} />
      <p>
        Дальше используйте адрес, который напечатан в терминале. Пути каталога, аккаунта и библиотеки добавляйте к этому
        адресу.
      </p>
      <h2>Создайте и проверьте свою карточку</h2>
      <ol>
        <li>
          Откройте <code>/catalog</code> и найдите «Архив полярной ночи» без входа. Затем на <code>/account</code>{' '}
          выберите «Создать аккаунт». Для упражнения на своей локальной базе используйте вымышленный адрес в домене
          example.test и отдельный пароль не короче 12 символов.
        </li>
        <li>
          Вернитесь в каталог и нажмите «Добавить игру». Укажите название тестовой игры, добавьте одну версию PC,
          задайте 2025 год и нажмите «Сохранить игру». Карточка описывает игру целиком, а платформенная версия хранит
          свойства выпуска на выбранной платформе.
        </li>
        <li>
          Откройте «Редактировать игру», смените год на 2026 и сохраните. Перезагрузите страницу и проверьте год. В
          блоке версии нажмите «Добавить в библиотеку», поставьте оценку 8 и сохраните кнопкой «Добавить версию». В{' '}
          <code>/library</code> проверьте личную запись с оценкой 8/10.
        </li>
        <li>
          «Убрать из библиотеки» удаляет личную запись и её заметку. Для проверки общей карточки нажмите «Удалить игру»,
          затем «Отмена» и перезагрузите страницу. Своя карточка должна остаться. Теперь уберите личную запись кнопками
          «Убрать из библиотеки» и «Убрать версию». Снова откройте удаление игры, нажмите «Подтвердить удаление» и
          обновите каталог. Тестовая карточка исчезнет, две демоигры останутся.
        </li>
      </ol>
      <h2>Если запуск остановился</h2>
      <ul>
        <li>
          При занятом порту БД измените <code>POSTGRES_PORT</code> в <code>.env.local</code>. Если вы задали{' '}
          <code>DATABASE_URL</code> вручную, обновите порт и в нём.
        </li>
        <li>
          При занятом порту сайта сначала задайте <code>BETTER_AUTH_URL=http://localhost:3001</code> в{' '}
          <code>.env.local</code>, затем выполните <code>bun run dev --port=3001</code>. После запуска используйте{' '}
          адрес из терминала.
        </li>
        <li>
          При отсутствии таблиц проверьте <code>DATABASE_URL</code> и выполните <code>bun run db:migrate</code>.
        </li>
      </ul>
      <p>
        <code>bun run db:down</code> остановит PostgreSQL и сохранит данные в томе Docker.
      </p>
      <h2>Карта файлов учебной библиотеки игр</h2>
      <dl className="file-map">
        <dt>
          <code>apps/game-library/src/app</code>
        </dt>
        <dd>Страницы каталога, библиотеки, справочников и аккаунта.</dd>
        <dt>
          <code>apps/game-library/src/features</code>
        </dt>
        <dd>Формы, запросы и серверные операции по разделам.</dd>
        <dt>
          <code>apps/game-library/schema.zmodel</code>
        </dt>
        <dd>Модели, метаданные полей и политики доступа ZenStack.</dd>
        <dt>
          <code>apps/game-library/prisma/migrations</code>
        </dt>
        <dd>SQL-миграции PostgreSQL.</dd>
        <dt>
          <code>libs/game-library-domain</code>
        </dt>
        <dd>
          Общий контракт фильтров URL и его тесты. Приложение подключает его через <code>workspace:*</code>.
        </dd>
        <dt>
          <code>AGENTS.md</code> и <code>.letar/AGENTS.base.md</code>
        </dt>
        <dd>Правила вашего проекта и снимок общих инструкций стартера.</dd>
      </dl>
      <h2>Игра, версия и личная запись</h2>
      <p>
        <code>Game</code> хранит карточку, жанры и студии. <code>PlatformRelease</code>{' '}
        хранит платформу, год и режимы кооператива. <code>LibraryEntry</code>{' '}
        связывает пользователя с выбранной версией и хранит его статус, оценку и заметку.
      </p>
      <p>
        Каталог доступен всем. Вошедший пользователь может создавать игры, жанры и студии и редактировать созданное им.
        Личные записи доступны только их владельцу. За эти права отвечают серверные политики.
      </p>
      <p>
        Год, платформа и режим кооператива в фильтре каталога должны совпасть у одной платформенной версии. Личная
        библиотека проверяет те же условия по сохранённой версии.
      </p>
      <h2>Команды проверки</h2>
      <CodeBlock label="Терминал · my-games" code={verificationCommands} />
    </>
  )
}

function Project() {
  return (
    <>
      <h2>Карта репозитория</h2>
      <dl className="file-map">
        <dt>
          <code>apps/web</code>
        </dt>
        <dd>Приложение Next.js с App Router и Chakra UI.</dd>
        <dt>
          <code>libs/</code>
        </dt>
        <dd>
          Общие библиотеки. Приложения подключают их через <code>workspace:*</code>.
        </dd>
        <dt>
          <code>AGENTS.md</code>
        </dt>
        <dd>Точка входа для разработчика и агента. Отсюда доступны правила проекта и шаблоны задач.</dd>
        <dt>
          <code>docs/working-with-agents.md</code>
        </dt>
        <dd>Шаблоны задания и отчёта с Git SHA, diff, результатами проверок и адресом превью.</dd>
      </dl>
      <h2>Запускайте проверки из корня</h2>
      <CodeBlock label="Терминал · проект" code={'bun run check\nbun run build'} />
      <p>
        <Link href={`${quickstartPath}#first-task`}>Возьмите первую задачу для своего проекта</Link> или изучите{' '}
        <Link href="/docs/game-example">пример связей между приложением, базой и общей библиотекой</Link>.
      </p>
    </>
  )
}

function Tutorial() {
  return (
    <>
      <p>
        Добавим к версии игры необязательный размер установки и проверим, что значение проходит через форму и
        сохраняется в PostgreSQL.
      </p>
      <h2>1. Измените модель</h2>
      <p>
        В <code>apps/game-library/schema.zmodel</code> добавьте поле в <code>PlatformRelease</code>.
      </p>
      <CodeBlock
        label="ZModel"
        code={'installSizeGiB Int? @gte(0) @lte(10000) @meta("form.title", "Размер установки, ГиБ")'}
      />
      <p>
        Пустое значение означает неизвестный размер. Сгенерируйте клиент и схемы форм, затем создайте локальную
        SQL-миграцию.
      </p>
      <CodeBlock
        label="Терминал · my-games"
        code={'bun run generate\nbun run db:migrate:dev --name release_install_size'}
      />
      <h2>2. Подключите поле к форме</h2>
      <ol>
        <li>
          В <code>src/lib/catalog-input.ts</code> приложения добавьте <code>installSizeGiB: true</code> в{' '}
          <code>ReleaseFields</code>.
        </li>
        <li>
          В <code>src/features/games/game-form.tsx</code> добавьте в <code>ReleaseFieldsRow</code> поле рядом с годом.
        </li>
      </ol>
      <CodeBlock label="TSX" code={'<AppForm.Field.Number name="installSizeGiB" hideControls />'} />
      <h2>3. Сохраните и верните значение</h2>
      <p>
        В <code>src/features/games/game-data.ts</code> добавьте{' '}
        <code>installSizeGiB: release.installSizeGiB ?? null</code> в общий объект записи версии. В{' '}
        <code>src/app/games/[id]/edit/page.tsx</code>{' '}
        добавьте поле в обе ветки, которые возвращают значения версий в редактор.
      </p>
      <p>
        Сохраните две версии игры с разными размерами, затем заново откройте карточку на редактирование. Проверьте
        числа, очистите одно поле и убедитесь, что после сохранения оно осталось пустым. Расширение упражнения с
        фильтром находится в <code>docs/learning-path.md</code> созданного проекта.
      </p>
      <CodeBlock label="Терминал · my-games" code={verificationCommands} />
    </>
  )
}

function Updates() {
  return (
    <>
      <h2>Обновите стартер до {starterVersion}</h2>
      <p>
        Проверьте исходную версию в <code>.letar/starter.json</code>{' '}
        и сохраните свои изменения в Git. Для проектов на 0.4.4 команда обновления уже есть в корневом{' '}
        <code>package.json</code>.
      </p>
      <CodeBlock label="Терминал · корень проекта" code={updateStarter} />
      <p>
        Если скрипта ещё нет, вызовите команду целевого пакета. Поддерживаемые исходные версии перечислены в{' '}
        <code>@letar/nx/compatibility/compatibility.json</code>.
      </p>
      <CodeBlock
        label="Терминал · корень проекта"
        code={updateStarterFallback}
      />
      <p>
        Команда установит пакеты, выполнит миграции Nx и запустит проверки. После успеха проверьте версию в{' '}
        <code>.letar/starter.json</code> и сравните изменения в Git. Навык <code>update-starter</code>{' '}
        появится в Codex и Claude Code.
      </p>
      <p>
        Посмотрите{' '}
        <Link href="/docs/agents#base-skills">базовые навыки</Link>, которые добавит обновление. На той же странице есть
        {' '}
        <Link href="/docs/agents#optional-skills">дополнительные навыки и команда подключения</Link>.
      </p>
      <h2>Подключите вход к существующему приложению</h2>
      <p>Подставьте имя своего Next.js-проекта. Сначала просмотрите список изменений.</p>
      <CodeBlock
        label="Терминал · корень проекта"
        code="bun run nx g @letar/nx:auth --project=web --mode=email --dry-run"
      />
      <p>
        После проверки повторите команду без <code>--dry-run</code> и настройте вход по
        <code>AUTH.md</code> в каталоге приложения.
      </p>
    </>
  )
}

const articles = {
  quickstart: Quickstart,
  'idea-to-roadmap': CodexPlanning,
  'codex-lessons': CodexLessons,
  vps: VpsGuide,
  handoff: HandoffGuide,
  project: Project,
  agents: AgentsGuide,
  'game-example': Games,
  tutorial: Tutorial,
  updates: Updates,
}
type PageProps = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return docs.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const doc = docs.find((item) => item.slug === slug)
  if (!doc) { notFound() }
  return { title: doc.label, description: doc.description }
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params
  const doc = docs.find((item) => item.slug === slug)
  if (!doc) { notFound() }
  const Article = articles[doc.slug]
  const next = getNextGuide(doc.slug)

  return (
    <div className="shell article-grid">
      <GuideNavigation key={slug} slug={slug} current={doc.label} />
      <article className="article">
        <h1>{doc.label}</h1>
        <p className="article-intro">{doc.description}</p>
        <Article />
        <div className="next-guide">
          <Link href={next.href}>
            {next.label} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </div>
  )
}
