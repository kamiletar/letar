import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AgentsGuide } from '@/app/_components/agents-guide'
import { CodeBlock } from '@/app/_components/code-block'
import { HandoffGuide } from '@/app/_components/handoff-guide'
import { VpsGuide } from '@/app/_components/vps-guide'
import {
  createApp,
  createGames,
  docs,
  firstTask,
  runCommand,
  setupGames,
  starterVersion,
  verificationCommands,
} from '@/app/_content'

function Quickstart() {
  return (
    <>
      <h2>Создайте проект</h2>
      <p>
        Понадобятся Node.js 24 от 24.22.1 и Bun 1.4.4 или 1.4.5. Версия {starterVersion} доступна в npm под тегом{' '}
        <code>next</code>.
      </p>
      <p>
        Запустите команду в PowerShell или Bash из каталога, в котором хотите создать проект. Установщик создаст{' '}
        <code>my-app</code> и поставит зависимости.
      </p>
      <CodeBlock label="Создание проекта" code={createApp} />
      <h2>Запустите проект</h2>
      <CodeBlock label="Локальный запуск" code={`cd my-app\n${runCommand}`} />
      <p>
        <a href="http://localhost:3000">Главная страница</a> ответит HTTP 200 и покажет заголовок{' '}
        <code>my-app</code>. Для этого проекта Docker и PostgreSQL не нужны.
      </p>
      <h2 id="first-task">Дайте агенту первую задачу</h2>
      <p>
        Откройте у агента папку{' '}
        <code>my-app</code>. Если Git ещё не настроен, создайте репозиторий и первый коммит, чтобы сравнить результат с
        исходной версией.
      </p>
      <CodeBlock label="Задание агенту" code={firstTask} />
      <p>
        Откройте превью, проверьте абзац и сравните diff. Для двух проектов дайте одному агенту это задание, а другому
        поручите изменить описание сайта в <code>apps/web/src/app/layout.tsx</code>{' '}
        второго проекта. Используйте порты 3001 и 3002 и подтвердите каждое изменение отдельно.
      </p>
      <Link href="/docs/agents" className="guide-card">
        <h3>Навыки и командная работа</h3>
        <p>Выберите проект, добавьте приложение или библиотеку и завершите сессию с проверками и Git SHA.</p>
      </Link>
      <h2 id="games">Пример с базой данных</h2>
      <p>
        <Link href="/docs/game-example">Учебная библиотека игр</Link> показывает PostgreSQL, авторизацию, формы и роли.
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
      <h2>Создайте учебный проект</h2>
      <p>
        Установите Node.js и Bun по <Link href="/docs/quickstart">быстрому старту</Link>{' '}
        и запустите Docker с Compose. Создайте проект из npm с флагом <code>--example games</code>.
      </p>
      <CodeBlock label="Терминал · родительский каталог" code={createGames} />
      <p>
        Откройте созданный каталог <code>my-games</code>, подготовьте базу и запустите приложение.
      </p>
      <CodeBlock label="Терминал · my-games" code={setupGames} />
      <h2>Добавьте первую игру</h2>
      <ol>
        <li>
          Откройте <a href="http://localhost:3000/account">страницу аккаунта</a> и зарегистрируйтесь с почтой и паролем.
        </li>
        <li>
          В <a href="http://localhost:3000/catalog">каталоге</a>{' '}
          найдите игру по слову «архив». Добавьте версию PlayStation 5 в библиотеку.
        </li>
        <li>
          В <a href="http://localhost:3000/library">личной библиотеке</a>{' '}
          измените статус, поставьте оценку и проверьте результат после перезагрузки.
        </li>
        <li>Вернитесь в каталог, создайте свою игру с платформенной версией и откройте её на редактирование.</li>
      </ol>
      <h2>Если запуск остановился</h2>
      <ul>
        <li>
          При занятом порту БД измените <code>POSTGRES_PORT</code> в <code>.env.local</code>. Если вы задали{' '}
          <code>DATABASE_URL</code> вручную, обновите порт и в нём.
        </li>
        <li>
          При занятом порту сайта выполните <code>bun run dev --port=3001</code> и задайте{' '}
          <code>BETTER_AUTH_URL=http://localhost:3001</code> в <code>.env.local</code>.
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
        <Link href="/docs/quickstart#first-task">Возьмите первую задачу для своего проекта</Link> или изучите{' '}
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
      <h2>Проверьте путь обновления</h2>
      <p>
        Исходная версия указана в <code>.letar/starter.json</code>. Поддерживаемые переходы перечислены в{' '}
        <code>@letar/nx/compatibility.json</code> целевой версии. В {starterVersion}{' '}
        предусмотрен переход с 0.3.1 из npm и с версий 0.1.8 и 0.2.0 из workspace.
      </p>
      <p>
        Миграции обновляют настройки Nx и снимок общих инструкций и добавляют недостающие навыки монорепозитория. Ваши
        инструкции и отредактированные навыки сохраняются. Перед запуском зафиксируйте исходное состояние в Git.
      </p>
      <h2>Выполните миграции</h2>
      <p>
        Когда точная целевая версия будет доступна в вашем реестре, создайте план и просмотрите изменения{' '}
        <code>package.json</code> и <code>migrations.json</code>.
      </p>
      <CodeBlock label="Терминал · проект" code={`bun run nx migrate @letar/nx@${starterVersion} --no-interactive`} />
      <CodeBlock
        label="Терминал · my-games"
        code={'bun install\nbun run nx g @letar/nx:upgrade-plan\nbun run nx migrate --run-migrations --agentic=false --create-commits=false --skip-install'}
      />
      <p>
        Если изменён снимок{' '}
        <code>.letar/AGENTS.base.md</code>, сравните его с версией из пакета. Перенесите собственные дополнения в{' '}
        <code>AGENTS.md</code> или{' '}
        <code>AGENTS.local.md</code>, восстановите исходный снимок из Git и повторите миграцию.
      </p>
      <p>
        Для существующего приложения или библиотеки добавьте навык командой{' '}
        <code>bun run nx g @letar/nx:skills --project=catalog</code>, указав имя своего Nx-проекта. Подробнее в{' '}
        <Link href="/docs/agents">руководстве по навыкам</Link>.
      </p>
      <h2>Проверьте проект и подтвердите обновление</h2>
      <p>
        Если в проекте есть команда <code>generate</code>, выполните её перед проверками.
      </p>
      <CodeBlock label="Терминал · проект" code={'bun run check\nbun run build'} />
      <p>
        В ранее созданном проекте без команды <code>check</code> выполните проверки по его README.
      </p>
      <CodeBlock label="Терминал · проект" code={'bun run nx g @letar/nx:upgrade-finalize --checks-passed'} />
      <p>
        Просмотрите итоговые изменения и зафиксируйте их. SQL-миграции приложения применяются отдельно командой{' '}
        <code>bun run db:migrate</code>.
      </p>
    </>
  )
}

const articles = {
  quickstart: Quickstart,
  vps: VpsGuide,
  handoff: HandoffGuide,
  project: Project,
  agents: AgentsGuide,
  'game-example': Games,
  tutorial: Tutorial,
  updates: Updates,
}
type PageProps = { params: Promise<{ slug: string }> }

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
  const next = docs[docs.indexOf(doc) + 1]

  return (
    <div className="shell article-grid">
      <aside className="doc-sidebar">
        <nav aria-label="Разделы документации">
          <Link className="sidebar-heading" href="/docs">Документация</Link>
          <ul>
            {docs.map((item) => (
              <li key={item.slug}>
                <Link href={`/docs/${item.slug}`} aria-current={item.slug === slug ? 'page' : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <article className="article">
        <h1>{doc.label}</h1>
        <p className="article-intro">{doc.description}</p>
        <Article />
        <div className="next-guide">
          {next
            ? (
              <Link href={`/docs/${next.slug}`}>
                {next.label} <span aria-hidden="true">→</span>
              </Link>
            )
            : (
              <Link href="/docs">
                Все разделы документации <span aria-hidden="true">→</span>
              </Link>
            )}
        </div>
      </article>
    </div>
  )
}
