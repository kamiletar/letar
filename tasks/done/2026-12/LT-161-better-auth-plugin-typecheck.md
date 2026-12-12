---
id: LT-161
title: Восстановить проверку типов плагинов Better Auth в Nx build
status: done
size: M
area: deps
priority: 3
blocked_by: []
owner: ""
stage: ""
source: LT-079
created: 2026-12-11
updated: 2026-12-12
closed: 2026-12-12
---

## Что и зачем

В текущем lock-файле `nx run @letar/auth:typecheck` падает с TS2322 на плагине OAuth Provider
в `create-auth/index.ts`. Поэтому штатный граф `dsperevod:build` останавливается до сборки приложения.
Сам Next build прошёл с отдельной PostgreSQL-базой. На `a2ba98f96` проверка типов и полный build
проходят. Better Auth и OAuth Provider обновлены до 1.7.30 в `9854c3c1d`, после LT-077.

## Приёмка

- Проверка типов и тесты `@letar/auth` проходят.
- Полный `dsperevod:build` проходит с временной PostgreSQL-базой и локальной конфигурацией авторизации.
- JWT, OAuth Provider и существующие профили работают после изменения.

## План

Проверить совместимость типов плагина с Better Auth 1.7.30 и сравнить с предыдущим lock-файлом.
В эксперименте свели Better Call к 1.4.6, Better Auth Utils к 0.5.2 и подтвердили общий физический
путь Better Auth Core, но TS2322 сохранился. Эксперимент отменён.

## Журнал

- 11 декабря 2026 года при проверке AH-013 воспроизведено различие типовых реестров
  двух peer-контекстов Better Auth Core 1.7.30. Приведение типа ограничено `init`
  плагина OAuth Provider. `nx run @letar/auth:typecheck` проходит.

## Итог

Уже применённое приведение типа init OAuth Provider совместимо с парой Better Auth и OAuth Provider 1.7.30. Пройдены typecheck и 102 теста @letar/auth. Полный nx build dsperevod прошёл с отдельной PostgreSQL, паролем в DATABASE_URL и временными BETTER_AUTH_SECRET и AUTH_ENCRYPTION_KEY.
