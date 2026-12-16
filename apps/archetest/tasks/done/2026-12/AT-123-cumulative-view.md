---
id: AT-123
title: Выделить просмотр накопленного отчёта из QuizIntro
status: done
size: S
area: results
priority: 2
blocked_by:
  - AT-088
  - AT-091
owner: archetest-dev
stage: ""
source: AT-088, детализация лендинга и страниц от 16.12.2026
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Лендинг, шаг 7 из 24. [Порядок и команды](/apps/archetest/tasks/README.md#лендинг-и-разделение-страниц).

Перенеси накопленный отчёт в отдельный компонент, пока оставив его на прежнем месте в `QuizIntro`. Это позволит открыть тот же отчёт на `/profile` без второй копии расчёта и PDF.

## Приёмка

- [x] Фильтры `cumulative-profile quiz-intro profile-details-i18n result-report`. Синтетический пример с двумя источниками отображает накопленные значения. При отсутствии накопленных данных не появляется фиктивный PDF.
- [x] Открой и закрой отчёт дважды. При открытии одна цель печати, после закрытия нет скрытого второго отчёта. Вид навигации, закладка и согласие не изменились.

## План

1. Сначала в новом `_components/cumulative-profile.spec.tsx` подготовь синтетический `QuizProgress` с различными значениями `cumulativeScores.normalized` и `averagedScores`. Проверь приоритет первого и поведение при отсутствии обоих. За основу возьми провайдеры `quiz-intro.spec.tsx`.
2. Создай `_components/cumulative-profile.tsx` с `CumulativeProfile` и входами `progress: QuizProgress`, `userId: string`. Перенеси из `_components/quiz-intro.tsx` построение `chartData`, `confidenceData`, ссылку в историю, `ProfileDetails`, `PersonalityRadarChart`, подпись бледных шкал и действия печати. Для одних средних оставь только доступную диаграмму и переход в историю. Не подменяй пропуски измеренными нулями в деталях.
3. Свяжи `PrintButton`, `ReportPdfButton` и `ResultReport` одним `cumulative-result-report`, `source="cumulative"`, исходными `reportMethodology`, `confidence`, `relevantCounts`. На старом экране оставь переключение, `#my-profile`, уведомление, закладку и согласие у родителя. Пока открытый профиль без баллов должен сохранять доступ к истории. Проверь фикстуру `renderIntro` для авторизованного пользователя без userId, задай ей тестовый ID.

## Журнал

- 2026-12-16: Фильтры cumulative-profile, quiz-intro, profile-details-i18n и result-report прошли. Синтетический отчёт использует накопленный балл, среднее только для диаграммы при отсутствии накопленных данных. Повторное монтирование даёт одну цель печати, после закрытия цели нет. Форматирование, lint и typecheck прошли.

## Итог

Накопленный отчёт выделен для отдельной страницы профиля.
