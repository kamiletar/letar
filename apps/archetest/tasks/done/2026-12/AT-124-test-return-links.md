---
id: AT-124
title: Направить новые ссылки входа и истории на тест и профиль
status: done
size: S
area: ux
priority: 2
blocked_by:
  - AT-092
  - AT-093
owner: archetest-dev
stage: ""
source: AT-088, детализация лендинга и страниц от 16.12.2026
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Лендинг, шаг 9 из 24. [Порядок и команды](/apps/archetest/tasks/README.md#лендинг-и-разделение-страниц).

Новые ссылки входа из `QuizGuidance`, `QuizResults` и `LegacyExpressResult` пока возвращают на корень. После AT-092 и AT-093 уже существуют отдельные страницы. Переключи только создаваемые ссылки. Обработчик прежних закладок относится к AT-094.

## Приёмка

- [x] Фильтры `quiz-navigation quiz-resume quiz-results`. Для EN после одного чтения `searchParams.get('callbackURL')` получено `/en/test#quiz-results`. Нет `/en/sign-in`, двойного кодирования или ответов в адресе.
- [x] На `/en/history` переход назад ведёт к `/en/profile`. Приглашение остаётся `/en` даже с параметрами текущего экрана. Настоящую ссылку никому не отправляй.

## План

1. Начни с нового `_lib/quiz-navigation.test.ts` для трёх экранов × двух языков. В `_components/quiz-resume.spec.tsx` и `quiz-results.spec.tsx` обнови ожидаемый адрес callback в проверках входа и отмены попытки. Тесты прежних входящих ссылок оставь.
2. В `_lib/quiz-navigation.ts` сохрани тип `screen`. В `getQuizSignInHref` формируй `/test#quiz-guidance`, `/test#quiz-results` либо `/test#quiz-saved-result`, для английского с префиксом `/en`. Кодируй весь путь один раз через `encodeURIComponent`. Оставь ссылку общего входа без языкового префикса. В `history/page.tsx` замени `/#my-profile` локализованным `/profile`.
3. Проверь `localSessionDestination` в `apps/archetest/src/lib/session-return.ts` на сохранение локального фрагмента и возврат к `/` для внешнего адреса и `/sign-in/complete`. В `quiz-results.tsx` сохрани ссылку приглашения `ShareResultButton` на чистый корень нужного языка и ссылку `/history#recent-profile-change`.

## Журнал

- 2026-12-16: Три экрана входа проверены в обеих локалях, callback закодирован однократно и сохраняет фрагмент. Проверки старых входящих закладок сохранены. История использует локализованный /profile. Фильтры quiz-navigation, quiz-resume, quiz-results, форматирование, lint и typecheck прошли.

## Итог

Локализованы новые ссылки возврата в тест и профиль.
