---
id: AT-122
title: Вынести три демонстрационные шкалы из таблицы специалиста
status: done
size: S
area: content
priority: 2
blocked_by:
  - AT-088
owner: archetest-dev
stage: ""
source: AT-088, детализация лендинга и страниц от 16.12.2026
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Лендинг, шаг 3 из 24. [Порядок и команды](/apps/archetest/tasks/README.md#лендинг-и-разделение-страниц).

В `for-professionals/_components/for-professionals-view.tsx` компонент `ReportExample` держит три локальные строки. Подготовь единственную константу для этого же примера в таблице специалиста, на главной и в подробном демо. Этот шаг сохраняет вид таблицы.

## Приёмка

- [x] Фильтры `example-profile for-professionals-view professional-shortcuts`. RU показывает 47,1%, EN 47.1%, обе локали показывают 0% у INA и отсутствие данных у HYI.
- [x] На `/for-professionals#report-example` есть одна таблица под прежним заголовком. Все три строки доступны без авторизации.

## План

1. В `for-professionals/_components/for-professionals-view.spec.tsx` зафиксируй существующий вывод для обоих языков, затем в новом `_data/example-profile.test.ts` задай контракт ещё отсутствующего экспорта.
2. В новом `_data/example-profile.ts` экспортируй `EXAMPLE_PROFILE` как неизменяемый список полей `code, score, answers` в порядке PAR 47.1 и 14, INA 0 и 2, HYI null и 0. Без имён, аккаунтов, дат или случайных значений. Подставь список вместо локального `rows` в `ReportExample`.
3. Оставь `formatProfilePercent`, условие `score === null`, подпись о синтетических данных, заголовки строк, `#report-example` и ссылку из оглавления. Не подключай расчёт баллов и реальные результаты.

## Журнал

- 2026-12-16: Фильтры example-profile, for-professionals-view, professional-shortcuts: 11 из 11. Без провайдера сессии под прежним заголовком ровно одна таблица. RU 47,1%, EN 47.1%, INA 0%, HYI без данных. Форматирование, lint и typecheck прошли.

## Итог

Прежний пример использует общую константу из трёх шкал.
