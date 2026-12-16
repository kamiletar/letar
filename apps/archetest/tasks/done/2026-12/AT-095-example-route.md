---
id: AT-095
title: Дать гостю интерактивный пример на /example
status: done
size: M
area: ux
priority: 2
blocked_by:
  - AT-087
  - AT-088
  - AT-092
owner: archetest-dev
stage: ""
source: AT-089, аудит очереди от 16.12.2026
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Лендинг, шаг 11 из 24. [Порядок и команды](/apps/archetest/tasks/README.md#лендинг-и-разделение-страниц).

По ссылке `/example` человек должен сам разобраться, что меняется от шкалы к шкале. На главной остаётся один компактный образец. Здесь дай раскрыть каждую строку без входа. Используй AT-122 и визуальные обозначения AT-087.

## Приёмка

- [x] Фильтры `example-view example-profile professional-shortcuts`. PAR даёт 47,1% или 47.1%, INA даёт 0%, HYI без процента. Проверены Tab, Enter, Space, открытие без JS и перенос длинных названий на 320 px.
- [x] Открой `/en/example` с тестовым черновиком. Раскрой все строки и вернись в тест. До перехода черновик и очередь не изменились, после перехода продолжилась та же порция. Демо нельзя принять за личный отчёт.

## План

1. В новом `example/example-view.spec.tsx` с настоящими словарями RU/EN проверь заголовок, подпись «Пример на вымышленных данных» / «Example using fictional data», три доступных раскрытия и локальную ссылку к тесту. Проверь возврат фокуса и видимость текста в открытом блоке.
2. Создай `example/page.tsx` и `example/_components/example-view.tsx`. Установи язык, заголовок «Как выглядит результат» / «What a result looks like». Выведи по `EXAMPLE_PROFILE` три нативных `details` с `summary`, первое открыто. Покажи полное имя, процент и количество ответов в каждой строке. Рендери содержимое на сервере, без обязательного JS. Не дублируй блок из трёх строк над самими раскрытиями.
3. Из строк собери scores без null и counts со всеми тремя ключами. Используй `getProfileScale(code, scores, counts)` и `formatProfilePercent` из `_lib/profile-sections.ts`. Для PAR объясни «Балл рассчитан по 14 ответам. Это доля от возможного балла по этим вопросам» / «The score is based on 14 answers. It is a share of the possible score for those questions». Ниже пример практики AT-087. Для INA «Два ответа дали 0 баллов. Для вывода данных мало» / «Two answers scored zero. There is too little information to draw a conclusion». Для HYI «На эту шкалу пока нет ответов» / «No answers for this scale yet».
4. Добавь «Перейти к тесту» / «Go to the test» на `/test` без предзагрузки и тихую ссылку на главную. Оставь `/for-professionals#report-example`. Не подключай `QuizContainer`, личный отчёт, сохранение, закладки, историю, экспорт, отправку или чтение профиля.

## Журнал

- 2026-12-16: Компонентные проверки example-view, example-profile и professional-shortcuts прошли. Chromium RU/EN 320 px без JS: Tab, Space, Enter, заголовок, три значения, перенос и адрес теста. В обоих языках открытие всех строк сохраняет черновик и очередь, после перехода продолжается исходная порция. Форматирование, lint и typecheck прошли.

## Итог

Вымышленный отчёт доступен на /example в обеих локалях.
