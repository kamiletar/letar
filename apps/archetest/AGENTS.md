# Archetest

Сначала используй доступные данные профиля. Не задавай повторных вопросов для рекомендаций,
парных и групповых сравнений, включая прототипы. См. [правило навыка](../../.agents/skills/archetest/SKILL.md#сначала-используем-готовый-профиль)
и [проверку пересчёта на примере команды](docs/team-brief/README.md).

Для любой визуальной задачи Архетеста сначала прочитай [навык archetest-horizon](../../.agents/skills/archetest-horizon/SKILL.md)
и [стандарт «Горизонт»](docs/horizon/README.md). Применяй его для дизайна, реализации и ревью экранов, графиков,
PDF и материалов бренда. В [брендбуке](docs/horizon/index.html) есть живые примеры. Эталон в галерее — вариант 06.
Токены, стили, шрифты и SVG хранятся в [src/theme/horizon](src/theme/horizon/).

Проверяй локально на синтетических данных. Выбирай сценарий по затронутой области.

- [Главная с сохранённым прогрессом и без него](docs/app-patterns.md#главная-с-сохранённым-прогрессом-at-166167).
- [Сквозная проверка отчёта и истории](PLAN_TESTING.md#сквозная-проверка-отчёта-и-истории).
- [Личные версии, обмен и отзыв](docs/personal-understanding.md#как-работает-обмен-в-0560) и [проверка печати для выбранного контакта](PLAN_TESTING.md).
- [Развитие личного разбора и «Кого я ищу?»](docs/profile-insights/README.md) и [интерактивные примеры](docs/profile-insights/index.html).
- [Инструкция и карточки по всему профилю](docs/guide-and-cards.md) и [прогноз порций с проверкой подбора вопросов](docs/coverage-pilot.md).
- [Сборка ролика из карточек](docs/social-video.md) и [исходники демонстрации «Я здесь»](docs/demo-video/README.md).
- [Аудит поисковых систем и замеры главной](docs/seo-audit-2026-12-21.md) и [решения владельца](docs/owner-decisions.md).
- [Методические гипотезы](docs/question-review/empathy-boundaries-research.md), [слепая оценка примеров](docs/assistant-cases/README.md) и [командный прототип](docs/team-brief/index.html).
- [Сверка, выпуск и откат банка вопросов](docs/question-bank-discrepancies.md#порядок-выпуска-банка-4).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
