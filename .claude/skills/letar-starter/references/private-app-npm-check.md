# Проверка приватного приложения в отдельном стартере

Используй эту процедуру, когда приложение выносит зависимость из Letar в публичный npm
или нужно проверить, что команда может подтянуть ту же ревизию приложения в своём стартере.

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
