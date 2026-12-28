cmake_minimum_required(VERSION 3.18)
project(ass-bridge LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Все приложения используют одну проверенную сборку с зависимостями внутри libass.
set(ASS_FILE "${CMAKE_CURRENT_SOURCE_DIR}/../jniLibs/${ANDROID_ABI}/libass.so")
if(NOT EXISTS "${ASS_FILE}")
    message(FATAL_ERROR "Нет libass для ${ANDROID_ABI}. См. libs/exoplayer-ass/native/README.md")
endif()
add_library(ass SHARED IMPORTED)
set_target_properties(ass PROPERTIES IMPORTED_LOCATION "${ASS_FILE}")

add_library(ass-bridge SHARED ass-bridge.cpp)
target_include_directories(ass-bridge PRIVATE include)
target_compile_definitions(ass-bridge PRIVATE LIBASS_AVAILABLE=1)
target_link_libraries(ass-bridge PRIVATE ass android jnigraphics log)
