import { CodeBlock } from './code-block'

export function VpsGuide() {
  return (
    <>
      <h2 id="prepare">Что понадобится до выпуска</h2>
      <p>
        Если библиотекой пока пользуетесь только вы, можно закончить на локальном запуске. Адрес localhost открывается
        на вашем компьютере. Закрытое превью можно разместить на VPS и открыть по SSH. Для публичного сайта понадобятся
        сервер, домен и HTTPS.
      </p>
      <nav aria-label="На этой странице" className="vps-contents">
        <p>На этой странице</p>
        <ul>
          <li>
            <a href="#prepare">Что понадобится до выпуска</a>
          </li>
          <li>
            <a href="#ssh">Проект и SSH</a>
          </li>
          <li>
            <a href="#game-deploy">Подготовка библиотеки игр</a>
          </li>
          <li>
            <a href="#preview">Закрытое превью</a>
          </li>
          <li>
            <a href="#server">Готовый сервер</a>
          </li>
          <li>
            <a href="#database">База данных</a>
          </li>
          <li>
            <a href="#production">Постоянный адрес</a>
          </li>
          <li>
            <a href="#troubleshooting">Если выпуск остановился</a>
          </li>
        </ul>
      </nav>
      <ul>
        <li>Владелец проекта выбирает, что выпускать, оплачивает сервер и продление домена, управляет доступом.</li>
        <li>
          VPS запускает приложение. Регистратор ведёт регистрацию домена, а DNS указывает, на какой сервер вести
          посетителей.
        </li>
        <li>HTTPS защищает соединение браузера с сервером. Его настраивают после проверки домена и маршрута.</li>
      </ul>
      <ol>
        <li>
          Выберите имя и согласуйте с владельцем план выпуска. Сначала завершите <a href="#preview">закрытое превью</a>.
        </li>
        <li>
          Для теста используйте отдельный поддомен. Вместо примера <code>app.example.test</code>{' '}
          укажите своё имя и в DNS добавьте запись A на подтверждённый публичный IPv4 VPS. Проверьте ответ через{' '}
          <code>nslookup</code> или панель DNS и сравните адрес с настройками сервера.
        </li>
        <li>
          Убедитесь, что бэкап восстанавливается, а предыдущий выпуск можно вернуть. Храните секреты отдельно от Git.
          Затем откройте{' '}
          <a href="#production">план публичного выпуска</a>, проверьте профиль и подтвердите настройку маршрута только
          для согласованного адреса.
        </li>
      </ol>
      <h2 id="ssh">Подготовьте проект и SSH</h2>
      <p>
        На рабочей машине нужны Docker с BuildKit и OpenSSH. Для первого выпуска подойдёт Ubuntu 24.04 amd64 с доступом
        по SSH. Сверьте отпечаток ключа сервера с данными из панели VPS.
      </p>
      <CodeBlock label="Терминал · корень проекта" code="bun run nx g @letar/nx:deploy --project=web" />
      <p>
        В примерах используются <code>vps.example.test</code>, пользователь <code>ubuntu</code>{' '}
        и порт 22. Подставьте свои данные. Выберите SSH-агент, настройки OpenSSH или путь к ключу. Пароль, если сервер
        его запросит, вводится в OpenSSH. Профиль хранит настройки и путь к ключу.
      </p>
      <h2 id="game-deploy">Подготовьте к сборке библиотеку игр</h2>
      <p>
        Для обычного проекта используйте <code>--project=web</code>, для библиотеки игр —{' '}
        <code>--project=game-library</code>. Следующие изменения проверены локально на 0.5.0 в отдельной копии
        библиотеки с работающим PostgreSQL.
      </p>
      <ol>
        <li>
          Сначала выполните <code>bun run setup:games</code>. Сохраните локальный <code>compose.yaml</code> под именем
          <code>{' compose.local.yaml'}</code> и добавьте <code>-f compose.local.yaml</code> после
          <code>{' docker compose'}</code> в скриптах <code>db:up</code> и <code>db:down</code> из
          <code>{' package.json'}</code>. Генератор положит отдельный производственный Compose в каталог
          <code>{' deploy/'}</code>.
        </li>
        <li>
          В <code>apps/game-library/next.config.mjs</code> сохраните функцию <code>configure</code>{' '}
          со всеми существующими настройками. Добавьте импорт в начало файла.
          <CodeBlock
            label="Импорт в next.config.mjs"
            code="import { standaloneConfig } from '../../deploy/next-standalone.mjs'"
          />
          Добавьте <code>...standaloneConfig</code> в возвращаемый объект перед своими параметрами.
        </li>
        <li>
          Сначала просмотрите план. Если он подходит, выполните генерацию, чтобы появился
          <code>{' deploy/next-standalone.mjs'}</code>, и соберите проект.
        </li>
      </ol>
      <CodeBlock
        label="План подготовки библиотеки"
        code="bun run nx g @letar/nx:deploy --project=game-library --dry-run"
      />
      <CodeBlock
        label="Локальная генерация и сборка"
        code={'bun run nx g @letar/nx:deploy --project=game-library\nbun run build'}
      />
      <p>
        Для выпуска на сервере нужен{' '}
        <a href="#database">PostgreSQL</a>. Подготовка и сборка проверены локально, выпуск библиотеки на VPS ещё
        предстоит проверить.
      </p>
      <h2 id="preview">Откройте закрытое превью</h2>
      <CodeBlock label="Первый выпуск" code="bun run deploy" />
      <ol>
        <li>
          Укажите хост и пользователя SSH. По умолчанию мастер использует порт 22, SSH-агент и режим без базы. Выберите
          дополнительные параметры, если нужен другой порт, файл ключа или PostgreSQL.
        </li>
        <li>
          Просмотрите проверку сервера. Для чистого VPS отдельно подтвердите создание каталога и установку Docker и
          Compose. Для установки нужны root или работающий <code>sudo -n</code>.
        </li>
        <li>
          После сборки сверьте ревизию, образ и план. Мастер просит <code>да</code>{' '}
          для локальной сборки без Git SHA или первые 12 символов SHA для сборки из чистого коммита.
        </li>
        <li>
          После проверки HTTP мастер откроет SSH-туннель и покажет адрес, например{' '}
          <code>http://127.0.0.1:49152</code>. Оставьте терминал открытым для просмотра.
        </li>
      </ol>
      <p>
        Ctrl+C закрывает туннель. Приложение продолжает работать на VPS. Команда <code>bun run deploy:open</code>{' '}
        снова откроет превью. Чтобы изменить сохранённые настройки, запустите <code>bun run deploy:init</code>.
      </p>
      <h2 id="server">Проверьте готовый сервер</h2>
      <p>
        SSH-пользователю нужен доступ к Docker напрямую или через{' '}
        <code>sudo -n</code>. Доступ к Docker даёт широкие права на хосте. Для проверки маршрутов на сервере нужен{' '}
        <code>curl</code>.
      </p>
      <CodeBlock
        label="Настройка и проверка VPS"
        code={'bun run deploy:init\nbun run deploy:plan --remote\nbun run deploy:bootstrap\nbun run deploy:status --json'}
      />
      <p>Выполняйте bootstrap, если удалённый план показывает необходимые изменения.</p>
      <h2 id="database">Выберите базу</h2>
      <dl className="file-map">
        <dt>
          <code>none</code>
        </dt>
        <dd>Для приложения без PostgreSQL. Первый выпуск чистого проекта работает в этом режиме.</dd>
        <dt>
          <code>postgres-compose</code>
        </dt>
        <dd>PostgreSQL 17 запускается с отдельным томом в Docker. Пароль создаётся при первом выпуске.</dd>
        <dt>
          <code>postgres-external</code>
        </dt>
        <dd>
          Укажите имя PostgreSQL 17 в профиле. Запишите закрытый DSN как <code>DATABASE_URL</code> в
          <code>.env.database</code> на VPS с правами 0600. Для production используйте TLS с{' '}
          <code>sslmode=verify-full</code>.
        </dd>
      </dl>
      <p>
        Оба варианта PostgreSQL требуют Compose 2.30 или новее. Перед миграцией проверяется резервная копия. Храните
        секреты приложения в <code>.env.runtime</code>{' '}
        в папке на VPS, которую показывает удалённый план. Для существующей базы проверьте{' '}
        <a href="https://github.com/kamiletar/letar/blob/main/libs/nx-starter/src/generators/deploy/files/README.md#postgresql-на-vps">
          порядок резервного копирования и восстановления
        </a>.
      </p>
      <p>
        Для рабочей библиотеки выберите PostgreSQL и оставьте демонстрационное наполнение отключённым. Параметр{' '}
        <code>GAME_LIBRARY_DEMO_SEED=true</code> предназначен для локальной учебной базы.
      </p>
      <h2 id="production">Подтвердите выпуск на постоянный адрес</h2>
      <p>
        Создайте профиль production с отдельными данными и своим доменом. Сохраните изменения в Git. Команда{' '}
        <code>bun run deploy --profile production</code>{' '}
        из чистого коммита покажет SHA и попросит первые 12 символов. Настройка Caddy подтверждается отдельно.
      </p>
      <CodeBlock
        label="Профиль и план выпуска"
        code={'bun run deploy:init --profile production\nbun run deploy:plan --profile production --remote\nbun run deploy:bootstrap --profile production\nbun run deploy:apply --profile production --dry-run'}
      />
      <p>
        Для автоматизации скопируйте ID плана и подставьте его вместо{' '}
        <code>ID_ИЗ_ПЛАНА</code>. Используйте один профиль, Git SHA и параметры в обоих вызовах. При обновлении
        PostgreSQL добавьте
        <code>--schema-compatible</code> с ID активного релиза после проверки совместимости образа со схемой.
      </p>
      <CodeBlock
        label="Применение и состояние выпуска"
        code={'bun run deploy:apply --profile production --confirm ID_ИЗ_ПЛАНА\nbun run deploy:status --profile production --json'}
      />
      <dl className="file-map">
        <dt>Существующий прокси</dt>
        <dd>
          Выберите <code>external</code>. Команда настройки маршрута покажет адрес приложения на VPS, например
          <code>http://127.0.0.1:34101</code>. Подключите домен и TLS к этому адресу в своём прокси.
        </dd>
        <dt>Управляемый Caddy</dt>
        <dd>
          Выберите <code>managed</code>{' '}
          и укажите публичный IPv4 сервера. Для публичного HTTPS нужны одна запись A на этот IP и свободные TCP-порты
          80/443. После проверки профиля и активного образа подтвердите маршрут.
        </dd>
      </dl>
      <CodeBlock
        label="План домена и применение"
        code={'bun run deploy:route --profile production --dry-run --json\nbun run deploy:route --profile production'}
      />
      <p>
        Итоговый адрес выглядит как <code>https://app.example.test</code>{' '}
        с вашим доменом вместо примера. После выдачи публичного сертификата статус подтвердит HTTPS.
      </p>
      <h2 id="troubleshooting">Если выпуск остановился</h2>
      <dl className="file-map">
        <dt>SSH</dt>
        <dd>Сверьте хост, пользователя, порт и отпечаток сервера. Проверьте доступность ключа или SSH-агента.</dd>
        <dt>Docker или порты</dt>
        <dd>
          Повторите удалённый план. Проверьте доступ к Docker и версию Compose. Если занят порт приложения, задайте
          свободный <code>--listen-port</code>{' '}
          в плане и при выпуске. Если у VPS уже есть прокси на 80/443, выберите внешний прокси.
        </dd>
        <dt>DNS или сертификат</dt>
        <dd>
          Сверьте запись A и лишние AAAA для управляемого IPv4-маршрута. Проверьте доступность 80/443 извне и снова
          запросите статус после выдачи сертификата.
        </dd>
        <dt>Приложение или миграция</dt>
        <dd>
          Сверьте активный и предыдущий SHA в <code>deploy:status</code>{' '}
          и проверьте журнал контейнера. При сбое миграции сверьте состояние базы и сохранённый бэкап перед новым
          выпуском. Команда <code>bun run deploy:rollback --profile production</code>{' '}
          переключает образ при совместимости с текущей схемой. Данные восстанавливаются отдельно из проверенной копии.
        </dd>
      </dl>
    </>
  )
}
