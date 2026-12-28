# Состав Animatrona Player

Промежуточная проверка FPA-030 от 28 декабря 2026 года. Перед приёмкой повторить на подписанном кандидате FPA-032.

## Что попало в APK

Для ARM64 сравнили lib/arm64-v8a/libass.so из debug 0.1.28 и имеющегося локального release с
jni/arm64-v8a/libass.so из [ass 0.4.0 в Maven Central](https://repo.maven.apache.org/maven2/io/github/peerless2012/ass/0.4.0/).
Три файла имеют SHA-256 `f13e8a925ddaa73074105f9af89123b2206edbe4b502d748a6217a261dc62df4`.
У исходного файла в libs/exoplayer-ass/android/src/main/jniLibs/arm64-v8a другой хеш.
Для сравнения выполнить llvm-strip --strip-unneeded с выводом в отдельный временный файл.
Его хеш совпал с APK. Вариант из prefab внутри AAR отличается.

По llvm-readelf -d динамические зависимости ограничены libz, libm, libdl и libc.
Для поиска встроенных компонентов использованы llvm-nm -D --defined-only и llvm-strings.
[Тег Android-обёртки](https://github.com/peerless2012/libass-android/tree/v0.4.0)
ссылается на [конфигурацию и подмодули сборки](https://github.com/peerless2012/libass-cmake/tree/d3f00a43ca66e42a2c34de964b1a7dbbfa9dbc8b/src).
Ревизии ниже взяты из git submodule status. Совпадение бинарника с AAR само по себе не доказывает воспроизводимость сборки из этих исходников.

| Компонент   | Ревизия в конфигурации | Признак в библиотеке                                  |
| ----------- | ---------------------- | ----------------------------------------------------- |
| libass      | bbb3c7f1570a           | ass_library_init                                      |
| FreeType    | 42608f77f207           | FT_Init_FreeType                                      |
| Fontconfig  | daa175d234b8           | FcInit                                                |
| FriBidi     | 68162babff4f           | fribidi_log2vis, GNU FriBidi 1.0.16                   |
| HarfBuzz    | c3fcbffa651c           | hb_shape                                              |
| libunibreak | 304585d8e2d6           | set_linebreaks_utf32                                  |
| Expat       | f9a3eeb3e09f           | EXPAT_ENTITY_DEBUG, зависимость ep_expat у Fontconfig |

## Сверка компонентов при сборке

С 0.1.30 цель apk-release сравнивает [уведомления](../src/notices.json) с двумя результатами сборки.

- Карта исходников Metro даёт имена и версии 19 пакетов JavaScript. Для пакетов @react-native без собственного файла LICENSE взят текст из react-native 0.89.1, для [metro-runtime](https://github.com/facebook/metro/blob/v0.88.2/LICENSE) — из тега Metro 0.88.2.
- Секция package модели Android Lint содержит 95 внешних зависимостей и три локальных модуля. Проверяем 96 записей с учётом react-native-svg. Два собственных модуля exoplayer-sync и exoplayer-ass исключены из сверки по точному имени. Их нативные зависимости проверяются отдельно.
- По POM из кэша Gradle сверены названия лицензий. Для guava, failureaccess и пустого listenablefuture учитывается родительский guava-parent. Общий текст Apache 2.0 приведён со списком координат. Уведомление okhttp3/internal/publicsuffix/NOTICE проверяется внутри APK.
- Шрифт Roboto Medium Numbers из media3-ui 1.5.1 имеет версию 2.137 и SHA-256 `acbf6c59d8c5765ffa9af2a839249e2800e0b107aad4045cf5c070765fa29322`. Включены уведомление Google и [лицензия семейства Roboto 2](https://github.com/googlefonts/roboto-2/blob/main/LICENSE).

При расхождении сначала проверить происхождение и условия поставки, затем обновить уведомление и повторить сборку.
Проверка состава не оценивает достаточность лицензий, вложенный код в нативных библиотеках и права на демонстрационные материалы.

## До отправки на модерацию

- Сверить [LGPL 2.1 из FriBidi](https://github.com/fribidi/fribidi/blob/68162babff4f39c4e2dc164a5e825af93bda9983/COPYING) со способом поставки.
  Проверить доступность соответствующих исходников, изменений, инструкций и материалов для повторной компоновки. Зафиксировать проверенный способ распространения.
- Сверить вложенные нативные компоненты и права на графику. Проверить доступ к уведомлениям с экрана «О приложении» без сети.
- Повторить сверку по каждому ABI кандидата. Для x86_64 отдельно проверить поведение без libass.
  Результат ARM64 на другие ABI не переносится.
