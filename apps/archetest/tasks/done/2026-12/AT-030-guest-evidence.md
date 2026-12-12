---
id: AT-030
title: Сохранить число ответов по шкалам в гостевой очереди
status: done
size: S
area: results
priority: 1
blocked_by: []
owner: archetest-dev-ux029
stage: ""
source: docs/ux-audit-2026-12-12.md (AT-029)
created: 2026-12-12
updated: 2026-12-12
closed: 2026-12-12
---

## Что и зачем

После завершения гостевой порции очередь содержит только предварительные баллы. Нужен снимок числа ответов, чтобы отличить измеренный ноль от отсутствия данных.

Шаг 1 из 30 по AT-029. Порядок и общие проверки — [в README](/apps/archetest/tasks/README.md#ux-029).

## Приёмка

- [x] Запись и чтение возвращают счётчики 3 и 0 без потерь. Старая и повреждённая добавочная часть не ломают чтение ответов.
- [x] По-прежнему нельзя прочитать запись чужого аккаунта. Серверный контракт и legacy express не изменены.

## План

Открой в первую очередь файлы ниже. Пути с `apps/` и `libs/` даны от корня, остальные — от `apps/archetest/src/app/[locale]/`.

- `_lib/quiz-pending.ts`
- `_lib/quiz-pending.test.ts`
- `_lib/client-scoring.ts`
- `_components/quiz-container.tsx` (handleFinish)
- `_components/quiz-resume.spec.tsx`

1. Проверь запись фикстуры с нулевым баллом по трём ответам и второй шкалой без ответов.
2. Добавь к pendingSchema необязательный previewRelevantCounts по кодам шкал. Принимай только целые от нуля до числа ответов. Ошибка в этом поле отбрасывает только снимок, сохраняя исходные ответы для отправки.
3. В handleFinish вычисли computeClientRelevantCounts один раз по currentQuestions и answers. Передай один результат в setRelevantCounts и savePendingQuiz рядом с previewScores. Поле не входит в submitQuizAction.

Начни с регрессионной проверки в указанном тесте или добавь соседний spec. После правки повтори на RU и EN. Из корня выполни команду ниже.

```sh
nx test archetest --excludeTaskDependencies --output-style=static -- quiz-pending quiz-resume
```

После успешной приёмки и закрытия карточки переходи к `AT-036`.

## Журнал

- 2026-12-12: Тесты RU и EN воспроизвели потерю счётчиков. После исправления nx test archetest --excludeTaskDependencies --output-style=static -- quiz-pending quiz-resume прошёл, 28 тестов. format, lint (0 ошибок, 30 прежних предупреждений) и typecheck:tsgo прошли. Проверены старые записи, границы счётчиков и изоляция аккаунтов. Изменение касается хранения и не меняет разметку.

## Итог

Завершённая очередь хранит валидный снимок покрытия шкал и сохраняет ответы при ошибке в снимке.
