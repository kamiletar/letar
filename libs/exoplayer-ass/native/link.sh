#!/bin/bash
set -euo pipefail
case "${1:?Укажите ABI}" in
  arm64-v8a) target=aarch64-none-linux-android21 ;;
  armeabi-v7a) target=armv7-none-linux-androideabi21 ;;
  x86_64) target=x86_64-none-linux-android21 ;;
  *) echo "Неизвестный ABI" >&2; exit 1 ;;
esac
cd "${2:?Укажите каталог объектов}"
export PATH="${ANDROID_NDK_HOME:?}/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH"
clang --target="$target" -Wl,--build-id=sha1 -Wl,--no-rosegment -Wl,--no-undefined-version -Wl,--fatal-warnings -Wl,--no-undefined -Wl,--gc-sections -shared -Wl,-soname,libass.so -o libass.so Ass.c.o -L. -Wl,--whole-archive -lexpat -lfontconfig -Wl,-Bstatic -lass -Wl,-Bdynamic -lfribidi -lfreetype -lharfbuzz -lunibreak -Wl,--no-whole-archive -lz -latomic -lm
llvm-strip --strip-unneeded libass.so
sha256sum libass.so
