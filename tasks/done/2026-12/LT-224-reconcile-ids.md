---
id: LT-224
title: Согласовать номера и статусы корневой очереди для LT-221
status: done
size: M
area: repo-audit
priority: 1
blocked_by: []
owner: letar-dev-mapqueue
stage: ""
source: Аудит Letar 2026-12-12
created: 2026-12-13
updated: 2026-12-13
closed: 2026-12-13
---

## Что и зачем

Один номер может обозначать разную работу в двух историях.

## Приёмка

- [x] Подготовить таблицу соответствий, проверить ссылки и blocked_by. Согласовать с исполнителем LT-221 до перенумерации. Сохранить уникальные карточки и итоги обеих веток.

## План

1. Сними `git rev-parse HEAD origin/main` и `git rev-list --left-right --count HEAD...origin/main`.
   Запусти `bun scripts/check-task-collisions.mjs HEAD origin/main`. Код 1 даёт пары для сверки,
   2 означает неполное сравнение. Для работы по локальным ссылкам сеть не нужна.
2. По обеим вершинам получи пути через `git ls-tree -r --name-only <SHA> tasks`, содержимое
   через `git show <SHA>:<путь>` и ссылки через `git grep -n -w LT-154 <SHA> --` для каждого ID.
   Сверь также одинаковые заголовки с разными статусами. Старый список ниже исторический,
   LT-091 и LT-102 уже перенесены в архив. Не отменяй решения из ebf595aa9 и 86896d2dc.
3. В журнал добавь новую таблицу для LT-240 с обоими SHA, путями, статусами, целевым ID,
   доказательством по содержимому и списком входящих ссылок и blocked_by с указанием ветки.
   Для одной работы сохрани ID origin/main, для уникальной локальной с занятым номером
   предложи последовательно свободные номера выше максимума обоих деревьев по возрастанию ID.
4. Сверь число пар с выводом скрипта и выполни `bun scripts/tasks.mjs check`. При неясном
   соответствии оставь открытым с конкретной причиной. Здесь нужна только карта, перенумерация
   в рабочей очереди возможна лишь после согласования по LT-221 и повторной сверки свободных ID.

## Журнал

13 декабря. Слева локальная c3b238073, справа origin/main c32565539. Первые две колонки
после ID показывают совпадение заголовка в противоположной ветке. Последние две показывают
другие корневые карточки, где встречается этот ID, включая шапку и архив. Прочерк означает
отсутствие точного совпадения. Таблица не задаёт автоматическую замену номеров.

| ID     | Для левой справа | Для правой слева | Ссылки слева   | Ссылки справа |
| ------ | ---------------- | ---------------- | -------------- | ------------- |
| LT-138 | LT-140           | —                | —              | —             |
| LT-140 | —                | LT-138           | LT-149         | —             |
| LT-142 | —                | —                | —              | —             |
| LT-143 | LT-178           | —                | —              | LT-142        |
| LT-154 | LT-179           | —                | LT-112         | —             |
| LT-155 | —                | —                | —              | —             |
| LT-156 | —                | —                | —              | —             |
| LT-173 | LT-176           | —                | LT-210         | LT-174        |
| LT-176 | —                | LT-173           | LT-210         | —             |
| LT-177 | —                | —                | LT-178, LT-180 | —             |
| LT-178 | —                | LT-143           | —              | —             |
| LT-179 | LT-181           | LT-154           | —              | LT-112        |
| LT-180 | —                | —                | —              | —             |

При одинаковом номере и заголовке статусы различаются у LT-080, LT-087, LT-088,
LT-091, LT-102, LT-109, LT-136, LT-161 и LT-164. У LT-087 закрыта локальная версия,
у LT-091, LT-102, LT-109, LT-136, LT-161 и LT-164 закрыта удалённая.

### Карта для LT-240 от 13 декабря 2026 года

Л — локальный main 1113db1a1b1dc98be4978a02046f7a3b15eff801, П — локальная ссылка origin/main c32565539589aa3df00cb26ef10e8daba48efe2d.
База 12b833e6467966d36568c29c7ec2fb5871391db8, расхождение 274 / 140 коммитов. Без fetch.
Включая архив, Л содержит 258 задач до LT-261, П — 172 до LT-181. Все номера базы присутствуют с обеих сторон.
Из 169 общих номеров у 156 одна тема, у 13 разные темы. Ещё пять работ совпали под разными номерами.
Контроль для копии — 161 общая работа, 97 только Л, 11 только П, всего **269**. В П отдельно добавить LT-141 и LT-174,
П181 объединить с Л179. Прочие уникальные работы П входят в таблицу конфликтов.

#### Конфликты номеров

В таблицах номера без префикса LT. Правая карточка всегда сохраняет свой ID, путь и статус.
Для левой показан результат. При совпадении работ взять путь П, объединить журналы и итоги.
Для восьми отдельных работ заменить номер в имени файла и поле id только в копии, каталог и суффикс сохранить.
Перед применением заново проверить свободные номера. При занятости пересчитать диапазон и согласовать с исполнителем LT-221.
В рабочей очереди ничего не перенумеровано.

| ID  | Л, путь и статус                                                             | П, путь и статус                                                             | Л → ID | Основание                                                                                                       |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------- |
| 138 | `tasks/done/2026-12/LT-138-starter-private-collaboration.md` done            | `tasks/done/2026-12/LT-138-quality-node24.md` done                           | 140    | Совпадение с П140 после замены ID. П138 про Node 24.                                                            |
| 140 | `tasks/done/2026-12/LT-140-deps-2026-12-10.md` done                          | `tasks/done/2026-12/LT-140-starter-private-collaboration.md` done            | 262    | Обновление Nx и lock, отдельно от совместной работы над Starter.                                                |
| 142 | `tasks/done/2026-12/LT-142-starter-release-skill.md` done                    | `tasks/done/2026-12/LT-142-starter-resume-task.md` done                      | 263    | Выпуск 0.4.0, отдельно от возобновления работы в новом чате.                                                    |
| 143 | `tasks/done/2026-12/LT-143-dobavit-diagnostiku-zapuska-letar-starte.md` done | `tasks/LT-143-starter-codex-pilot.md` blocked                                | 178    | Одна команда --doctor. Сохранить исходную 0.4.3 и перенос в 0.5.2 из П178. П143 — пилот с участниками.          |
| 154 | `tasks/LT-154-legacy-glob-7.md` idea                                         | `tasks/done/2026-12/LT-154-starter-managed-skills.md` done                   | 179    | Совпадение с П179 после замены ID. П154 про обновление навыков.                                                 |
| 155 | `tasks/LT-155-git-hook-force-with-lease.md` idea                             | `tasks/done/2026-12/LT-155-starter-update-command.md` done                   | 264    | Ложный отказ Git-хука при обновлении тега, отдельно от команды обновления Starter.                              |
| 156 | `tasks/done/2026-12/LT-156-starter-release-skill-043.md` done                | `tasks/done/2026-12/LT-156-komandy-ocheredi-zadach-i-changelog-v-st.md` done | 265    | Восстановление релиза 0.4.3, отдельно от очереди и CHANGELOG 0.4.4.                                             |
| 173 | `tasks/done/2026-12/LT-173-workflow-test-write-field-city.md` done           | `tasks/done/2026-12/LT-173-starter-051-release.md` done                      | 176    | Совпадение с П176 после замены ID. П173 — выпуск 0.5.1.                                                         |
| 176 | `tasks/done/2026-12/LT-176-session-main-handoff.md` done                     | `tasks/done/2026-12/LT-176-workflow-test-write-field-city.md` done           | 266    | Передача сессии через main, отдельно от теста Field.City.                                                       |
| 177 | `tasks/done/2026-12/LT-177-shared-project-skill.md` done                     | `tasks/LT-177-obobschit-pervyy-zapusk-prilozheniy-cher.md` idea              | 267    | Связь навыков двух сред, отдельно от Compose.                                                                   |
| 178 | `tasks/LT-178-share-project-skill-guide.md` idea                             | `tasks/done/2026-12/LT-178-starter-doctor.md` done                           | 268    | Руководство --link и --check, отдельно от --doctor.                                                             |
| 179 | `tasks/done/2026-12/LT-179-starter-update-reminder.md` done                  | `tasks/LT-179-legacy-glob-7.md` idea                                         | 181    | Одно напоминание 0.5.3. Сохранить из Л179 публикацию 0289d7c16 и хеши CI, из П181 — пометку о локальном архиве. |
| 180 | `tasks/done/2026-12/LT-180-starter-skill-sync.md` done                       | `tasks/LT-180-proverit-obnovlenie-css-what-v-tsepochka.md` idea              | 269    | Проверка общего навыка приватного приложения, отдельно от css-what.                                             |

Дополнительная цель Л179 → `tasks/done/2026-12/LT-181-starter-update-reminder.md` done. Совпадения Л138, Л154, Л173 проверены посимвольно после замены id.
Для Л143 и Л179 сверены различия реализации и выпуска. Состав 13 пар совпал с check-task-collisions (код 1).

#### Разные статусы одной работы

Сохранять ID и путь выбранной стороны. Перенести уникальные записи журнала и итоги, исправить относительные ссылки при смене каталога.

| ID  | Л                                                                            | П                                                                | Выбор для копии и основание                                                               |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 020 | `tasks/LT-020-tier1-hub-client-first.md` idea                                | `tasks/LT-020-tier1-hub-client-first.md` blocked                 | Л · по решению владельца только при первом запросе Tier 1.                                |
| 021 | `tasks/LT-021-account-merge-prod-run.md` idea                                | `tasks/LT-021-account-merge-prod-run.md` blocked                 | Л · только при появлении дублей, без запуска на проде.                                    |
| 024 | `tasks/done/2026-12/LT-024-forms-coordinator-token-history.md` done          | `tasks/LT-024-forms-coordinator-token-history.md` blocked        | Л · ротация подтверждена, историю оставить.                                               |
| 025 | `tasks/done/2026-12/LT-025-git-history-cleanup-decision.md` done             | `tasks/LT-025-git-history-cleanup-decision.md` blocked           | Л · владелец оставляет историю без переписывания.                                         |
| 080 | `tasks/LT-080-glitchtip-s2-connectivity.md` blocked                          | `tasks/LT-080-glitchtip-s2-connectivity.md` ready                | Л · требуется доступность s3 для проверки доставки.                                       |
| 087 | `tasks/done/2026-11/LT-087-proverit-upstream-fiks-regressii-post-up.md` done | `tasks/LT-087-proverit-upstream-fiks-regressii-post-up.md` ready | Л · защита nullable и 23 проверки типов. Для LT-221 сверить перенос кода и версий 3.10.3. |
| 088 | `tasks/LT-088-ustranit-ostavshiesya-lint-i-test-sboi-p.md` blocked           | `tasks/LT-088-ustranit-ostavshiesya-lint-i-test-sboi-p.md` ready | Л · одобрение сохранено, нужны доступ к GitHub и проверка двух баз.                       |
| 109 | `tasks/LT-109-nx-24-1-0.md` review                                           | `tasks/done/2026-12/LT-109-nx-24-1-0.md` done                    | П · Nx 24.1.0, миграция ESLint, CI ab8a2ad74. Сохранить локальные проверки.               |
| 136 | `tasks/LT-136-nx-task-based-affected.md` ready                               | `tasks/done/2026-12/LT-136-nx-task-based-affected.md` done       | П · сравнение графов и успешный CI PR #2 и main.                                          |
| 161 | `tasks/LT-161-better-auth-plugin-typecheck.md` ready                         | `tasks/done/2026-12/LT-161-better-auth-plugin-typecheck.md` done | П · 102 теста и сборка dsperevod с отдельной БД.                                          |
| 164 | `tasks/LT-164-auth-standard-email-and-tabs.md` idea                          | `tasks/done/2026-12/LT-164-auth-standard-email-and-tabs.md` done | П · реализация LT-165–168 и LT-170, переход приложений в LT-169.                          |

#### Зависимости и ссылки

Проверены все поля blocked_by. На 13 конфликтующих номеров и П181 зависимостей нет.
У П143 сохранить ожидание выпуска в next и согласия участников. В Л LT-213 зависит от LT-080 и LT-212,
LT-077 от LT-161. В П LT-077 ждёт LT-079. Сохранить более свежую зависимость Л и историю обеих проверок.
После объединения LT-079 и LT-161 закрыты, для LT-077 остаётся общий прогон. Не закрывать её автоматически.
Других входящих зависимостей на номера таблиц нет. В LT-002, LT-010 и LT-017 оставить условия Л.
Старые ожидания решения владельца из П020, П021, П024 и П025 не возвращать.

Правила переноса для LT-240 и LT-221

- В Л обновить LT-112 (glob → LT-179), LT-149 и обе копии infra-deps-update (Nx → LT-262),
  LT-210 (Field.City → LT-176, передача → LT-266), source у Л178 и Л180 и обе private-app-npm-check (→ LT-267).
  В Л140 исправить собственное упоминание. Ссылки П сохраняют номера П.
- В обеих копиях infra-deploy/references/first-release.md ссылка Л138 по смыслу ведёт к **П177**.
  Совпадают первый запуск Меры, отсутствие контейнера и специальная ветка mera. Не направлять к П140.
- Сохранить исторические номера в LT-224, описании переноса Л179 → П181, starter-release,
  примерах repo/evals и записях AT-059, AT-060 о прошлой коллизии. Внешние файлы здесь не менялись.
- При смене статусов отдельно сверить ссылки на пути LT-164 и LT-136 в документации.
  Для одинаковых статусов и заголовков с разными телами сверить изменения от базы, включая решения владельца.

Входящие упоминания по git grep -InwE на обоих SHA, включая source, самоотсылки и исторические примеры.
Исключена декларация id. После пути указаны номера строк исходного снимка. Для каждого ID сначала перечислены ссылки Л, затем П.

- **LT-020** · Л — `.agents/skills/repo/evals/evals.json:72`, `.agents/skills/repo/references/audit.md:84`, `.claude/skills/repo/evals/evals.json:72`, `.claude/skills/repo/references/audit.md:84`, `tasks/README.md:40` · П — нет
- **LT-021** · Л — `.agents/skills/repo/evals/evals.json:72`, `.agents/skills/repo/references/audit.md:84`, `.claude/skills/repo/evals/evals.json:72`, `.claude/skills/repo/references/audit.md:84`, `tasks/README.md:40` · П — нет
- **LT-024** · Л — `.agents/skills/repo/evals/evals.json:72`, `.claude/skills/repo/evals/evals.json:72` · П — нет
- **LT-025** · Л — `.agents/skills/repo/evals/evals.json:72`, `.claude/skills/repo/evals/evals.json:72` · П — нет
- **LT-080** · Л — `.agents/skills/repo/evals/evals.json:67`, `.claude/skills/repo/evals/evals.json:67`, `tasks/LT-213-ai-release-validation.md:10,20,33`, `tasks/LT-224-reconcile-ids.md:64`, `tasks/README.md:91`, `tasks/done/2026-12/LT-081-sourcemaps-uploader-exit-timeout.md:24` · П — `tasks/done/2026-12/LT-081-sourcemaps-uploader-exit-timeout.md:24`
- **LT-087** · Л — `.agents/skills/infra-deps-update/SKILL.md:125`, `.agents/skills/infra-deps-update/references/verification.md:40`, `.agents/skills/repo/evals/evals.json:67`, `.claude/docs/starter-architecture.md:122`, `.claude/docs/zenstack-post-update-null-comparison-regression.md:113,124`, `.claude/skills/infra-deps-update/SKILL.md:125`, `.claude/skills/infra-deps-update/references/verification.md:40`, `.claude/skills/repo/evals/evals.json:67`, `CHANGELOG.md:136`, `tasks/LT-086-obnovlenie-zavisimostey-2026-11-21.md:65,90`, `tasks/LT-224-reconcile-ids.md:64,65`, `tasks/done/2026-11/LT-092-starter-design.md:93` · П — `.agents/skills/infra-deps-update/SKILL.md:125`, `.agents/skills/infra-deps-update/references/verification.md:46`, `.claude/docs/starter-architecture.md:122`, `.claude/docs/zenstack-post-update-null-comparison-regression.md:113`, `.claude/skills/infra-deps-update/SKILL.md:125`, `.claude/skills/infra-deps-update/references/verification.md:46`, `CHANGELOG.md:35`, `scripts/intentional-pins.json:217,226,235,244,253,262,271,280,289`, `tasks/LT-086-obnovlenie-zavisimostey-2026-11-21.md:65,90`, `tasks/done/2026-11/LT-092-starter-design.md:93`
- **LT-088** · Л — `.agents/skills/infra-deps-update/references/verification.md:95`, `.agents/skills/repo/evals/evals.json:67`, `.agents/skills/repo/references/audit.md:79,83`, `.claude/skills/infra-deps-update/references/verification.md:95`, `.claude/skills/repo/evals/evals.json:67`, `.claude/skills/repo/references/audit.md:79,83`, `tasks/LT-086-obnovlenie-zavisimostey-2026-11-21.md:78,96,102`, `tasks/LT-224-reconcile-ids.md:64`, `tasks/README.md:38`, `tasks/done/2026-12/LT-242-studio-patch.md:3,19,29,33`, `tasks/done/2026-12/LT-243-kami-e2e-patch.md:3,19,29,33,37` · П — `.agents/skills/infra-deps-update/references/verification.md:89`, `.claude/skills/infra-deps-update/references/verification.md:89`, `tasks/LT-086-obnovlenie-zavisimostey-2026-11-21.md:78,96,102`
- **LT-109** · Л — `.agents/skills/repo/evals/evals.json:67`, `.claude/skills/repo/evals/evals.json:67`, `tasks/LT-224-reconcile-ids.md:65,66` · П — `.claude/docs/chakra-typegen-shared-node-modules-race.md:27`
- **LT-136** · Л — `.agents/skills/nx-monorepo/reference/affected.md:70`, `.agents/skills/repo/evals/evals.json:67`, `.claude/docs/nx-affected-source-based-inference.md:27`, `.claude/skills/nx-monorepo/reference/affected.md:70`, `.claude/skills/repo/evals/evals.json:67`, `.github/workflows/ci.yml:48`, `tasks/LT-224-reconcile-ids.md:65,66` · П — `.claude/docs/nx-affected-source-based-inference.md:23`
- **LT-138** · Л — `.agents/skills/infra-deploy/references/first-release.md:55`, `.claude/skills/infra-deploy/references/first-release.md:55`, `tasks/LT-224-reconcile-ids.md:50,51` · П — нет
- **LT-140** · Л — `.agents/skills/infra-deps-update/SKILL.md:121`, `.agents/skills/infra-deps-update/references/verification.md:8,22,27,31`, `.claude/skills/infra-deps-update/SKILL.md:121`, `.claude/skills/infra-deps-update/references/verification.md:8,22,27,31`, `tasks/LT-224-reconcile-ids.md:50,51`, `tasks/done/2026-12/LT-140-deps-2026-12-10.md:53`, `tasks/done/2026-12/LT-149-dopolnit-navyk-obnovleniya-zavisimostey.md:11,19` · П — нет
- **LT-142** · Л — `tasks/LT-224-reconcile-ids.md:52,53` · П — нет
- **LT-143** · Л — `tasks/LT-224-reconcile-ids.md:53,60` · П — `tasks/done/2026-12/LT-142-starter-resume-task.md:41`
- **LT-154** · Л — `tasks/LT-224-reconcile-ids.md:30,54,61`, `tasks/done/2026-12/LT-112-transitive-audit-dec03.md:44,63` · П — нет
- **LT-155** · Л — `tasks/LT-224-reconcile-ids.md:55` · П — нет
- **LT-156** · Л — `tasks/LT-224-reconcile-ids.md:56` · П — `.claude/docs/npm-publish-from-monorepo.md:173`
- **LT-161** · Л — `.agents/skills/infra-deps-update/references/verification.md:169`, `.agents/skills/repo/evals/evals.json:67`, `.claude/skills/infra-deps-update/references/verification.md:169`, `.claude/skills/repo/evals/evals.json:67`, `tasks/LT-077-obnovit-sovmestimye-zavisimosti-i-ustran.md:9,71`, `tasks/LT-224-reconcile-ids.md:65,66`, `tasks/done/2026-12/LT-079-razobrat-ostavshiesya-oshibki-obschih-bu.md:50,60`, `tasks/done/2026-12/LT-160-dsperevod-build-fixture.md:34` · П — `.agents/skills/infra-deps-update/references/verification.md:163`, `.claude/skills/infra-deps-update/references/verification.md:163`, `tasks/done/2026-12/LT-079-razobrat-ostavshiesya-oshibki-obschih-bu.md:50,60`, `tasks/done/2026-12/LT-160-dsperevod-build-fixture.md:34`
- **LT-164** · Л — `.agents/skills/repo/evals/evals.json:67`, `.claude/docs/email-code-verification-pattern.md:4`, `.claude/skills/repo/evals/evals.json:67`, `CHANGELOG.md:30`, `apps/auth-hub/tasks/done/2026-12/AH-013-shared-email-sign-in.md:12`, `tasks/LT-169-auth-existing-apps-rollout.md:12`, `tasks/LT-224-reconcile-ids.md:65,66`, `tasks/done/2026-12/LT-165-auth-email-challenge.md:11`, `tasks/done/2026-12/LT-166-auth-session-sync.md:11`, `tasks/done/2026-12/LT-167-auth-email-flow-ui.md:13`, `tasks/done/2026-12/LT-168-starter-email-auth.md:14`, `tasks/done/2026-12/LT-170-auth-portable-packages.md:12`, `tasks/done/2026-12/LT-223-audit-links.md:23` · П — `apps/auth-hub/tasks/done/2026-12/AH-013-shared-email-sign-in.md:11`, `tasks/LT-169-auth-existing-apps-rollout.md:12`, `tasks/done/2026-12/LT-165-auth-email-challenge.md:11`, `tasks/done/2026-12/LT-166-auth-session-sync.md:11`, `tasks/done/2026-12/LT-167-auth-email-flow-ui.md:13`, `tasks/done/2026-12/LT-168-starter-email-auth.md:14`, `tasks/done/2026-12/LT-170-auth-portable-packages.md:12`
- **LT-173** · Л — `tasks/LT-210-ai-handoff-cases.md:31`, `tasks/LT-224-reconcile-ids.md:57,58` · П — `tasks/done/2026-12/LT-174-starter-windows-full-package.md:11`
- **LT-176** · Л — `.agents/skills/repo/evals/evals.json:36,37`, `.claude/skills/repo/evals/evals.json:36,37`, `tasks/LT-210-ai-handoff-cases.md:31`, `tasks/LT-224-reconcile-ids.md:57,58` · П — нет
- **LT-177** · Л — `.agents/skills/letar-starter/references/private-app-npm-check.md:104`, `.claude/skills/letar-starter/references/private-app-npm-check.md:104`, `tasks/LT-178-share-project-skill-guide.md:11`, `tasks/LT-224-reconcile-ids.md:59`, `tasks/done/2026-12/LT-180-starter-skill-sync.md:11` · П — нет
- **LT-178** · Л — `tasks/LT-224-reconcile-ids.md:53,59,60` · П — нет
- **LT-179** · Л — `.agents/skills/letar-starter/references/starter-release.md:137`, `.claude/skills/letar-starter/references/starter-release.md:137`, `apps/archetest/tasks/done/2026-12/AT-059-ux-journey-regression.md:53`, `apps/archetest/tasks/done/2026-12/AT-060-ux-evaluation.md:48`, `tasks/LT-224-reconcile-ids.md:54,61`, `tasks/done/2026-12/LT-179-starter-update-reminder.md:31` · П — `tasks/done/2026-12/LT-112-transitive-audit-dec03.md:44,63`
- **LT-180** · Л — `tasks/LT-224-reconcile-ids.md:59,62` · П — нет
- **LT-181** · Л — `.agents/skills/letar-starter/references/starter-release.md:137`, `.claude/skills/letar-starter/references/starter-release.md:137`, `tasks/LT-224-reconcile-ids.md:61`, `tasks/done/2026-12/LT-179-starter-update-reminder.md:31` · П — нет

#### Контроль карты

- 2026-12-13: Сверены 430 исходных карточек, 13 конфликтов и 11 расхождений статусов. Проверены пути, содержимое, входящие упоминания, blocked_by и уникальность 269 целевых ID. tasks check прошёл по 46 проектам. Исполнитель LT-221 не назначен, согласование перед перенумерацией остаётся обязательным.

## Итог

Карта для LT-240 готова. Пять работ сопоставлены, для восьми предложены LT-262–269. Перед переносом сверить дельту и согласовать карту с исполнителем LT-221. Нумерация и ветки не менялись.
