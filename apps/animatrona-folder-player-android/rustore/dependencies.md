# Состав нативного рендерера ASS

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

## До отправки на модерацию

- Сверить [LGPL 2.1 из FriBidi](https://github.com/fribidi/fribidi/blob/68162babff4f39c4e2dc164a5e825af93bda9983/COPYING) со способом поставки.
  Проверить доступность соответствующих исходников, изменений, инструкций и материалов для повторной компоновки. Зафиксировать проверенный способ распространения.
- Собрать тексты лицензий и уведомления всех компонентов, включая зависимости JavaScript и Android, шрифты и графику. Проверить доступ с экрана «О приложении» без сети.
- Повторить сверку по каждому ABI кандидата. Для x86_64 отдельно проверить поведение без libass.
  Результат ARM64 на другие ABI не переносится.
