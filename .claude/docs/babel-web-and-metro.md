# Babel для веба и Metro

Корневой `@babel/core` и веб-пресеты имеют мажор 8. `libs/chakra-provider/.babelrc` и
`libs/yandex-metrika/.babelrc` подключают `scripts/babel-web.json`. Конфиг включается при прямой
компиляции Babel из каталога библиотеки. Сборки Next.js по-прежнему транспилируют исходники
через SWC, а Vitest запускает их через Vite.

Веб-конфиг сохраняет автоматический JSX, удаляет типы TypeScript и оставляет ESM для веб-сборки.
Для браузеров сохраняется прежний широкий диапазон целей. Вместо `useBuiltIns: "usage"`
плагин `babel-plugin-polyfill-corejs3` добавляет импорты из core-js 3. Обе библиотеки объявляют
собственные зависимости `@babel/runtime@8` и `core-js@3`, из которых загружаются сгенерированные
импорты. Node должен удовлетворять требованиям Babel 8. В Letar используется Node 24.

Metro, его worker и трансформер React Native используют свои зависимости Babel 7. Плагин
Worklets в Animatrona Mobile запускает дополнительную трансформацию Babel и разрешает core
как peer-зависимость. `@babel/core@7` в манифесте Mobile удерживает этот вызов на совместимой
ветке. Корневой рантайм Babel 7 доступен сборкам Metro.

После обновления этих пакетов проверь прямую компиляцию TSX с `cwd` каждой веб-библиотеки.
В production ожидай импорт из `react/jsx-runtime` и полифиллы для используемых браузерных API.
Собери production-бандлы Animatrona Mobile и TV через Metro. В Mobile сборка должна доходить
до файлов VisionCamera с директивой `worklet`.

[Руководство по переходу на Babel 8](https://babeljs.io/docs/v8-migration).
