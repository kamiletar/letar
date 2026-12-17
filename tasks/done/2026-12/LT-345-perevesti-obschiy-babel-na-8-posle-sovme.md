---
id: LT-345
title: Перевести веб-библиотеки на Babel 8 и сохранить Babel 7 в Metro
status: done
size: M
area: infra
priority: 3
blocked_by: []
owner: infra-dev-babel8
stage: ""
source: ""
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Обновить корневой компилятор до Babel 8. Перевести Chakra Provider и Яндекс Метрику на прямые
пресеты, сохранив Babel 7 в нативных сборках Animatrona.

## Приёмка

- Оба приложения собирают Metro-бандлы после обновления общего Babel либо используют явно отделённый компилятор.
- Проверены потребители Babel в Nx и согласованы версии core, preset-react и runtime.

## Журнал

- 2026-12-16. Один и тот же TSX проходит через React Native 0.87.1 на Babel 7.29.20 и падает на Babel 8.1.8
  с требованием `^7.0.0-0`. Обычная JSX-компиляция через Babel 8.1.8 и preset-react 8.1.5 проходит.

- 2026-12-16. В изолированной установке Babel 8.1.8 собрал веб-JSX, а Metro 0.88.2, его worker и
  трансформер React Native 0.89.1 разрешили Babel 7.29.20. Нативный TSX скомпилировался этим трансформером.
- Конфигурации `libs/chakra-provider/.babelrc` и `libs/yandex-metrika/.babelrc` через
  `@nx/react/babel@24.1.1` проходят на Babel 7 и требуют тот же мажор при запуске на Babel 8.
  Для обновления нужно перевести эти пресеты на совместимые настройки и сравнить JSX и полифилы.

- 2026-12-16. Полная сборка Mobile выявила отдельный вызов Babel в Worklets. Плагин получал
  Babel 8 из корня и падал на пресете TypeScript 7 при обработке VisionCamera. Явная
  devDependency `@babel/core@^7.29.20` в Mobile удерживает этот peer на Babel 7.
- После установки прямые прогоны компилируют исходники обеих веб-библиотек на Babel 8.1.8,
  включая автоматический JSX и полифиллы из core-js 3.51. Сборки Metro 0.88.2 для Mobile и TV
  прошли на Babel 7.29.20. Обе сборки имеют байткод Hermes, а карты указывают на рантайм Babel 7.
- Прошли 20 тестов веб-библиотек и 48 тестов Animatrona Mobile и TV, lint и проверка типов.
  Animatrona Landing собран и отвечает HTTP 200. Все восемь проверок целостности зависимостей прошли.

## Итог

Веб-конфигурации используют Babel 8 и core-js 3. Сборки Metro и Worklets используют Babel 7. См. [Babel для веба и Metro](/.claude/docs/babel-web-and-metro.md).
