import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CodeBlock } from '@/app/_components/code-block'
import { docs, packBash, packPowerShell, setupCommands, verificationCommands } from '@/app/_content'

function Quickstart() {
  return (
    <>
      <h2>Что понадобится</h2>
      <p>
        Git, Node.js 24 от 24.22.1, ровно Bun 1.4.4 и запущенный Docker Compose v2. Для сборки пакетов нужен исходный
        checkout Letar с установленными зависимостями.
      </p>
      <p>
        Перед созданием проекта проверьте <code>bun --version</code>. CLI 0.2.0 принимает только 1.4.4.
      </p>
      <h2>1. Создайте проект из архивов</h2>
      <p>
        Пакеты 0.2.0 пока собираются из исходников. Выберите команды для своей оболочки и запустите их из корня Letar.
        Каталог <code>my-games</code> в папке временных файлов должен быть свободен.
      </p>
      <CodeBlock label="PowerShell · Letar" code={packPowerShell} />
      <CodeBlock label="Bash · Letar" code={packBash} />
      <h2>2. Запустите библиотеку</h2>
      <p>
        В каталоге <code>my-games</code> настройте окружение, запустите PostgreSQL и заполните демоданные.
      </p>
      <CodeBlock label="Терминал · my-games" code={setupCommands} />
      <h2>3. Добавьте первую игру</h2>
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
    </>
  )
}

function Project() {
  return (
    <>
      <h2>Карта файлов</h2>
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
        <code>@letar/nx/compatibility.json</code>{' '}
        целевой версии. В 0.2.0 предусмотрен переход с 0.1.8 из workspace. Первый публичный выпуск ещё не опубликован.
      </p>
      <p>
        Миграции обновляют настройки Nx и снимок общих инструкций. Приложения, библиотеки, схема, SQL и ваши правила
        остаются в вашем репозитории. Сохраните исходное состояние в Git перед запуском.
      </p>
      <h2>Выполните миграции</h2>
      <p>
        Когда точная целевая версия будет доступна в вашем реестре, создайте план и просмотрите изменения{' '}
        <code>package.json</code> и <code>migrations.json</code>.
      </p>
      <CodeBlock label="Терминал · my-games" code={'bun run nx migrate @letar/nx@0.2.0 --no-interactive'} />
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
      <h2>Проверьте проект и подтвердите обновление</h2>
      <CodeBlock label="Терминал · my-games" code={verificationCommands} />
      <CodeBlock label="Терминал · my-games" code={'bun run nx g @letar/nx:upgrade-finalize --checks-passed'} />
      <p>
        Просмотрите итоговые изменения и зафиксируйте их. SQL-миграции приложения применяются отдельно командой{' '}
        <code>bun run db:migrate</code>.
      </p>
    </>
  )
}

const articles = { quickstart: Quickstart, project: Project, tutorial: Tutorial, updates: Updates }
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
