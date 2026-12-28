#!/bin/bash
set -euo pipefail
case "${1:?Укажите ABI}" in
  arm64-v8a) work=/work ;;
  armeabi-v7a) work=/work-armv7 ;;
  x86_64) work=/work-x86 ;;
  *) echo "Неизвестный ABI" >&2; exit 1 ;;
esac
export NDK=/opt/android-ndk-r28b
export PATH="$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH"
mkdir -p "$work"
cd "$work"
if [ ! -f "$NDK/source.properties" ]; then
 echo 'f574d3165405bd59ffc5edaadac02689075a729f  /tmp/ndk.zip' | sha1sum -c -
 unzip -qo /tmp/ndk.zip -d /opt
fi
if [ ! -f libass-android/REVISIONS.txt ]; then
 tar xzf /tmp/src.tar.gz
fi
cpp=$work/libass-android/lib_ass/src/main/cpp
src="$cpp/libass-cmake/src"
sed -i "s/^SUBDIRS = gen.tab lib bin doc test$/SUBDIRS = gen.tab lib bin test/" "$src/fribidi/Makefile.am"
if [ ! -f $work/prepared ]; then
 for p in unibreak fribidi fontconfig ass; do
  echo "Preparing $p"
  (cd "$src/$p"; NOCONFIGURE=1 ./autogen.sh)
 done
 (cd "$src/expat/expat"; ./buildconf.sh)
 touch $work/prepared
fi
mkdir -p $work/out/lib/pkgconfig
cat >$work/out/lib/pkgconfig/zlib.pc <<'PC'
Name: zlib
Description: Android NDK system zlib
Version: 1.3.0.1-motley
Libs: -lz
PC
cmake -S "$cpp" -B $work/out -G Ninja -DCMAKE_TOOLCHAIN_FILE="$NDK/build/cmake/android.toolchain.cmake" -DANDROID_ABI="$1" -DANDROID_PLATFORM=android-21 -DANDROID_STL=c++_shared -DCMAKE_BUILD_TYPE=RelWithDebInfo
export CMAKE_BUILD_PARALLEL_LEVEL=2
export MAKEFLAGS=-j2
cmake --build $work/out --parallel 2
llvm-strip --strip-unneeded $work/out/libass.so -o $work/base.so
sha256sum "$work/base.so"
mkdir -p objects
cp out/CMakeFiles/ass.dir/Ass.c.o out/lib/lib{ass,expat,fontconfig,fribidi,freetype,harfbuzz,unibreak}.a objects/
