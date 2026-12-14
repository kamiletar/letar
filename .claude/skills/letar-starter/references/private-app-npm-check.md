# Проверка приватного приложения в отдельном стартере

## Когда коллега видит старые правила

1. В обеих оболочках из корня workspace выполни `git -C apps/domain-auction rev-parse HEAD`.
   При разных SHA сначала найди коммит с правкой навыка и проверь его наличие в приватном
   origin. Обновление родительского workspace и переключение submodule различаются.
   При первом подключении используй `bun run letar-attach-app domain-auction <git-url>`.
   При повторном подключении передай только имя и сверь SHA ещё раз.
2. Открой `skills/project-domain-auction/SKILL.md` в корневых каталогах `.agents/` и
   `.claude/`. Обе точки входа должны вести к `apps/domain-auction/AGENTS.md` и
   `apps/domain-auction/.agents/skills/project-domain-auction/SKILL.md`. Именно в последнем
   файле и его `references/` сохраняй проверенные приёмы проекта. Фиксируй их в Git приложения.
3. Проверь и вход из каталога приложения. В EXDN `CLAUDE.md` читает `@AGENTS.md`, а
   `.claude/skills/project-domain-auction/SKILL.md` открывает
   `../../../.agents/skills/project-domain-auction/SKILL.md`. Разрешай ссылки на справку
   от каталога общего файла. Проверь, что они открываются в свежем клоне.
4. Сверь версию установленного `@letar/nx`. Если схема генератора `skills` содержит
   `check`, из корня запусти
   `bun run nx g @letar/nx:skills --project=domain-auction --check --no-interactive`.
   Код 0 подтверждает наличие общего текста и ожидаемую ссылку Claude внутри проекта.
   Корневые точки входа, содержимое справки и SHA проверяются отдельно. На старых
   версиях используй ручную сверку из шагов 1–3.

## Переход со старых копий

Проверено на приложении `web` в локальной сборке 0.5.2. Подставь имя Nx-проекта.
Сначала выполни проверку без записи и сравни два проектных файла и их справочники.

```sh
bun run nx g @letar/nx:skills --project=web --check --no-interactive
```

Для одинаковых копий, включая разницу CRLF и LF, выполни переход и повтори проверку.

```sh
bun run nx g @letar/nx:skills --project=web --link --no-interactive
bun run nx g @letar/nx:skills --project=web --check --no-interactive
```

В diff проверь сохранность общего текста и относительную ссылку в файле Claude.
При разных текстах сначала объедини правила команды вручную, перенеси связанные файлы
и проверь ссылки. Повтори переход после согласования одинакового текста в обоих файлах.

## Установка и проверки

1. Для повторяемой проверки зафиксируй версии стартера, пакета и SHA приложения. Создай
   workspace в пустом каталоге вне Letar, выполни команды из корня нового workspace
   после генерации. Ниже пример для EXDN на публичном Letar Starter 0.4.4.

   ```bash
   npx --yes create-letar@0.4.4 workspace
   cd workspace
   git init
   bun run letar-attach-app domain-auction <git-url>
   git -C apps/domain-auction switch --detach <sha>
   bun install --registry=https://registry.npmjs.org
   bun install --frozen-lockfile --registry=https://registry.npmjs.org
   ```

2. Сверь `starterVersion` в `.letar/starter.json` и версию в
   `node_modules/@letar/nx/package.json`. Сверь SHA приложения через
   `git -C apps/domain-auction rev-parse HEAD`. Проверь точную версию зависимости
   в манифесте приложения и установленном пакете. Значение `dist.integrity` из
   npm должно совпадать с записью этой версии пакета в `bun.lock`.

   ```bash
   npm view @letar/email-auth@0.1.0 dist.integrity --registry=https://registry.npmjs.org
   bun run nx run-many -t lint typecheck test build --projects=domain-auction
   ```

3. Запиши версии, SHA и результаты целей по отдельности. Сквозную проверку входа для
   EXDN запускай по его README с локальными PostgreSQL, MailHog и Chromium. Отдельно
   фиксируй, выполнена ли она с проверяемой версией из npm.

## Первый запуск общего приложения

Перед подключением через `letar-attach-app` проверь корень Git, доступ к приватному origin
и свободный путь в `apps/`. При повторном подключении сохрани URL, SHA, ветку и рабочие правки
существующей сабрепы. Если у приложения свой корневой workspace и lockfile, открой его отдельно.

Для превью запусти dev-target из `project.json` приложения. Сверь по заголовку страницы,
что открылось общее приложение. Корневой `bun run dev` в свежем стартере может запустить учебный проект.
После первого запуска проверь diff `AGENTS.md`. Next.js может добавить служебный блок
`BEGIN:nextjs-agent-rules`. Зафиксируй этот факт в отчёте и сохрани правила команды.

## Сверка gitlink при переносе в Letar

Сверь SHA приватного приложения и gitlink в выбранном коммите Letar. Для SHA,
который может отставать от вершины приватного `main`, проверь, что он доступен
в свежем клоне и входит в историю `origin/main`.

```bash
git ls-tree <letar-sha> apps/domain-auction
git clone --no-checkout <git-url> exdn-verify
git -C exdn-verify merge-base --is-ancestor <sha> origin/main
git -C exdn-verify show <sha>:package.json
```

`git ls-tree` должен показать режим `160000` и проверяемый SHA. Стандартная
сверка версий Letar выполняется командой `node scripts/check-lock-workspace-versions.mjs --index`
после добавления gitlink и `bun.lock` в индекс в рабочем дереве с инициализированным
сабмодулем. Зафиксируй, если проверка пропустила другие сабмодули.

## Типичные ошибки и подводные камни

- При повторном подключении EXDN на `8293518` в стартере 0.4.3 оба входа сохранились,
  но `bun run check` остановился на форматировании таблицы DA-037. В одноразовой копии
  после `bun run dprint fmt apps/domain-auction/tasks/DA-037-esia-access.md` прошли
  все шесть целей. Указывай отдельно результат исходного SHA и изменённой копии.
- Код 1 от `--check` возможен даже при одинаковых старых копиях. Проверка ожидает
  ссылку. Если правила различаются, `--link` останавливается до записи. Сверь оба
  файла с исходными, чтобы сохранить правки каждого участника.
- Успешная проверка в отдельном стартере не гарантирует перенос gitlink в локальную
  main Letar. В LT-272 пробный перенос `8a4972962` на `44cb86bea` обнаружил отсутствие
  gitlink и конфликт `bun.lock`, хотя в origin/main привязка уже была. Сверь деревья
  обеих веток и запиши блокер при конфликте.

- Пин `workspace:*` работает только там, где библиотека есть в workspace. Подключи
  точную версию из npm в манифесте приложения и проверь её установку в стартере.
  Ручная подмена зависимости локальным архивом проверяет установку архива.
- При изолированной установке Bun точка входа пакета разрешается из каталога
  потребителя. В `apps/domain-auction` выполни
  `node -p "require.resolve('@letar/email-auth/server')"` и прочитай
  `package.json` рядом с найденной точкой входа.
- В связанном worktree pre-push сообщал, что не нашёл SHA EXDN локально, хотя
  `git submodule update --init -- apps/domain-auction` скачал этот SHA. Итог
  хука с нулём проверенных сабмодулей оставляет доступность коммитов непроверенной.
  В этом случае сверь дерево Letar и примени проверку свежим клоном из origin.
- Для EXDN 0.3.1 на `6023692` проверены установка `@letar/email-auth@0.1.0`
  из публичного npm, lint, typecheck, шесть тестов и production-сборка в стартере
  0.4.4. Браузерный прогон с этим способом установки вынесен в приёмку DA-011.
