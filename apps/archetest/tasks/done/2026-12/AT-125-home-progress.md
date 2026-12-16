---
id: AT-125
title: Получать на главной только счётчики прогресса владельца
status: done
size: S
area: data
priority: 2
blocked_by:
  - AT-088
  - AT-090
owner: archetest-dev
stage: ""
source: AT-088, детализация лендинга и страниц от 16.12.2026
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Лендинг, шаг 13 из 24. [Порядок и команды](/apps/archetest/tasks/README.md#лендинг-и-разделение-страниц).

`getQuizProgressAction` помимо счётчиков читает весь профиль, уведомления и средние. Для новой главной достаточно признака владельца и счётчиков. Создай маленький серверный источник данных, пока не подключай его к корню.

## Приёмка

- [x] Фильтры `home-progress quiz-bank-progress`. Гость не обращается к БД прогресса. Две сессии подряд читают только свои счётчики, ошибка одной не раскрывает предыдущие.
- [x] Сравни ключи возвращаемого объекта с перечнем. У владельца с 100% покрытия и одной доступной заменой сохраняются `availableCount=1` и `hasOnlyUpdatedQuestions=true`. Ноль вызовов `getRandomQuestionsAction` и `getQuizProgressAction`.

## План

1. Добавь `_lib/home-progress.test.ts` с подменой сессии и чтения прогресса. В новом серверном `_lib/home-progress.ts` реализуй `readHomeProgress()` без параметров от клиента. Следуй серверным импортам `getQuizProgressAction` из `_actions/quiz.action.ts`. Бери только `getSession()`, затем `getEnhancedPrisma(await getDbUser(session))` и `readQuizBankProgress(db, session.user.id)` из `_lib/quiz-bank-progress.ts`.
2. Верни объект `{ userId, progress, unavailable }`. Гость — null, null, false без обращения за счётчиками. Владелец — ID из сессии и поля `totalAnswered, totalSkipped, totalQuestions, coveragePercent, availableCount, hasOnlyUpdatedQuestions, sessionsCount`. Перечисли разрешённые поля явно. Не считывай тексты вопросов, баллы, ответы для отчёта, статус согласия, уведомления. Не кешируй между аккаунтами.
3. При ошибке счётчиков оставь проверенный ID, progress null и unavailable true. При ошибке сессии — оба null и unavailable true. Оба случая дают путь к тесту, отсутствие подтверждённой сессии при сбое исключает показ гостевых данных. Служебное исключение маршрутизации фреймворка не гаси. Никаких изменений схемы, общей функции подсчёта или `page.tsx`.

## Журнал

- 2026-12-16: Фильтры home-progress и quiz-bank-progress прошли. Сессии двух владельцев читают только свой ID; при ошибке счётчики не раскрываются. Гость не обращается к БД прогресса. Доступная замена при 100% сохраняется. В тестах подключён серверный маркер Next и настоящий обработчик служебных исключений. Форматирование, lint и typecheck прошли.

## Итог

Серверная сводка содержит только разрешённые счётчики владельца.
