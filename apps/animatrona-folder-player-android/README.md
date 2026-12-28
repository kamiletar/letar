# Animatrona Player для Android

Отдельное автономное приложение. Работает с выбранной папкой сезона. Разработка идёт по [очереди FPA](tasks/README.md).

## Подготовка Windows

В коротком каталоге Letar нужны Node 24, Bun, Nx, JDK 17 или новее, Android SDK 37 с Build Tools 37.0.0, NDK 28.2.13676358 и CMake 3.22.1. Укажите JAVA_HOME, ANDROID_HOME и добавьте platform-tools в PATH. Ключи и local.properties в Git не добавлять. Из корня выполните `bun install`. Gradle Wrapper берётся из установленного пакета React Native.

## Команды из корня

- `nx run @letar/animatrona-folder-player-android:debug` собирает debug APK в android/app/build/outputs/apk/debug. JS упакован в APK, Metro на телефоне не нужен.
- `nx run @letar/animatrona-folder-player-android:start` устанавливает и запускает приложение на подключённом устройстве с отладкой по USB.
- `nx run-many -t test lint typecheck:tsgo --projects=@letar/animatrona-folder-player-android` проверяет проект.
- `bun scripts/tasks.mjs next FPA` показывает очередь. Для тестов используйте [контрольные сезоны](/libs/folder-scan/README.md).

Идентификатор com.letar.animatrona.player сверить с консолью RuStore перед первой подписью. Отладочную сборку не публиковать.
