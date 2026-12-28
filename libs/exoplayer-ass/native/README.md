# Сборка libass для Android

Animatrona Player, Mobile и TV получают libass и мост из одного модуля exoplayer-ass.
В [списке компонентов](../android/src/main/assets/animatrona-ass.json) находятся тексты лицензий и ссылки на закреплённые версии.
[Контрольные суммы](sha256.json) относятся к готовым libass.so после llvm-strip.
Скрипт подписи проверяет состав каждого ABI конечного APK, включая уведомления.

## Исходники

В чистом каталоге с копией этих скриптов выполните

```bash
git clone --branch v0.4.0 --depth 1 --recurse-submodules --shallow-submodules https://github.com/peerless2012/libass-android.git
python3 sources.py
gzip -dc src.tar.gz | sha256sum
```

Скрипт берёт содержимое коммитов Git, записывает десять ревизий в REVISIONS.txt и исключает локальные изменения.
Для исходного комплекта SHA-256 распакованного tar равен `0317c2267e3c8c8ba09dac1cc0f5bf8db72d1b128f35e0054f5b24d27be563ce`.
При различиях версий Git и tar сверяйте ревизии и содержимое файлов. Для сборки из комплекта используйте приложенный src.tar.gz.

## Сборка

Воспроизведение рассчитано на отдельный контейнер Ubuntu 24.04 x86_64.
Установите build-essential cmake ninja-build autoconf automake libtool gperf gettext autopoint pkg-config python3 git unzip curl ca-certificates nasm libxml2-utils gtk-doc-tools flex bison.
Поместите src.tar.gz в /tmp/src.tar.gz и [Android NDK r28b для Linux](https://dl.google.com/android/repository/android-ndk-r28b-linux.zip) в /tmp/ndk.zip.
Сборка использует API 21, системную zlib NDK, исключает генерацию страниц справки FriBidi и оставляет исходный код самой библиотеки без изменений.

| ABI         | Рабочий каталог |
| ----------- | --------------- |
| arm64-v8a   | /work           |
| armeabi-v7a | /work-armv7     |
| x86_64      | /work-x86       |

```bash
bash build.sh arm64-v8a
bash build.sh armeabi-v7a
bash build.sh x86_64
```

В каждом каталоге получаются base.so и objects/. При смене исходников начните с чистого контейнера.

## Повторная компоновка и замена FriBidi

Для выбранной архитектуры распакуйте архив объектов в отдельный каталог. Пример для ARM64

```bash
export ANDROID_NDK_HOME=/opt/android-ndk-r28b
tar xzf arm64-v8a.tar.gz
bash link.sh arm64-v8a objects
```

Сравните SHA-256 objects/libass.so с sha256.json. Для замены FriBidi измените её исходники в lib_ass/src/main/cpp/libass-cmake/src/fribidi внутри копии архива исходников.
Сохраните верхний каталог libass-android в изменённом /tmp/src.tar.gz. Выполните build.sh в чистом контейнере и замените только objects/libfribidi.a в распакованном комплекте новым архивом из рабочего каталога.
Повторите link.sh. Хеш изменённой библиотеки будет другим.

Для проверки своей сборки замените файл android/src/main/jniLibs/<ABI>/libass.so в копии exoplayer-ass, пересоберите приложение в debug и проверьте ASS на устройстве нужной архитектуры.
Для установки используйте отдельное тестовое устройство или другой applicationId. Ключи издателя для такой проверки не нужны.
