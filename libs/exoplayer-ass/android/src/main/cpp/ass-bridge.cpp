/**
 * ass-bridge.cpp — JNI мост к libass для рендеринга ASS/SSA субтитров
 *
 * Предоставляет нативные методы для AssSubtitleDecoder.kt:
 * - nativeInit: инициализация libass
 * - nativeLoadTrack: загрузка ASS контента
 * - nativeRender: рендеринг кадра в Bitmap
 * - nativeDestroy: освобождение ресурсов
 */

#include <jni.h>
#include <android/log.h>
#include <android/bitmap.h>
#include <cstring>
#include <string>
#include <memory>
#include <vector>
#include <algorithm>

#define LOG_TAG "AssBridge"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGW(...) __android_log_print(ANDROID_LOG_WARN, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

#if LIBASS_AVAILABLE
#include <ass/ass.h>

// Один контекст на экземпляр AssSubtitleDecoder.
struct AssContext {
    ASS_Library* library = nullptr;
    ASS_Renderer* renderer = nullptr;
    ASS_Track* track = nullptr;
    int width = 1920;
    int height = 1080;
};

static jfieldID handleField(JNIEnv* env, jobject decoder) {
    return env->GetFieldID(env->GetObjectClass(decoder), "nativeHandle", "J");
}

static AssContext* getContext(JNIEnv* env, jobject decoder) {
    return reinterpret_cast<AssContext*>(env->GetLongField(decoder, handleField(env, decoder)));
}

/**
 * Блендинг одного ASS_Image в bitmap
 */
static void blend_image(uint32_t* dst, int dst_stride, ASS_Image* img) {
    uint8_t r = (img->color >> 24) & 0xFF;
    uint8_t g = (img->color >> 16) & 0xFF;
    uint8_t b = (img->color >> 8) & 0xFF;
    uint8_t a = 255 - (img->color & 0xFF);  // ASS использует инвертированную альфу

    uint8_t* src = img->bitmap;
    uint32_t* dst_row = dst + img->dst_y * dst_stride + img->dst_x;

    for (int y = 0; y < img->h; y++) {
        for (int x = 0; x < img->w; x++) {
            uint8_t alpha = (src[x] * a) / 255;
            if (alpha == 0) continue;

            uint32_t* pixel = &dst_row[x];

            // Android RGBA_8888 хранит компоненты с уже применённой прозрачностью.
            auto* rgba = reinterpret_cast<uint8_t*>(pixel);
            rgba[0] = (r * alpha + rgba[0] * (255 - alpha)) / 255;
            rgba[1] = (g * alpha + rgba[1] * (255 - alpha)) / 255;
            rgba[2] = (b * alpha + rgba[2] * (255 - alpha)) / 255;
            rgba[3] = alpha + rgba[3] * (255 - alpha) / 255;
        }
        src += img->stride;
        dst_row += dst_stride;
    }
}

#endif // LIBASS_AVAILABLE

extern "C" {

/**
 * Инициализация libass
 */
JNIEXPORT jboolean JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeInit(
    JNIEnv* env,
    jobject thiz,
    jint width,
    jint height,
    jstring fontDir
) {
#if LIBASS_AVAILABLE
    if (getContext(env, thiz)) return JNI_FALSE;
    auto ctx = std::make_unique<AssContext>();

    // Инициализация библиотеки
    ctx->library = ass_library_init();
    if (!ctx->library) {
        LOGE("Failed to init ass library");
        return JNI_FALSE;
    }

    // Настройка директории шрифтов
    if (fontDir != nullptr) {
        const char* fonts = env->GetStringUTFChars(fontDir, nullptr);
        ass_set_fonts_dir(ctx->library, fonts);
        env->ReleaseStringUTFChars(fontDir, fonts);
    }

    // Инициализация рендерера
    ctx->renderer = ass_renderer_init(ctx->library);
    if (!ctx->renderer) {
        LOGE("Failed to init ass renderer");
        ass_library_done(ctx->library);
        ctx.reset();
        return JNI_FALSE;
    }

    ctx->width = width;
    ctx->height = height;

    // Настройка размера кадра
    ass_set_frame_size(ctx->renderer, width, height);
    ass_set_storage_size(ctx->renderer, width, height);

    // Настройка шрифтов (fallback)
    ass_set_fonts(ctx->renderer, "/system/fonts/Roboto-Regular.ttf", "sans-serif", ASS_FONTPROVIDER_AUTODETECT, nullptr, 1);

    // Масштаб шрифтов — будет установлен из Java на основе DPI экрана
    // По умолчанию 3.0 для мобильных (можно переопределить через setFontScale)
    ass_set_font_scale(ctx->renderer, 3.0);

    env->SetLongField(thiz, handleField(env, thiz), reinterpret_cast<jlong>(ctx.release()));
    LOGI("ASS initialized: %dx%d, font scale: 1.5", width, height);
    return JNI_TRUE;
#else
    LOGW("libass not available - ASS rendering disabled");
    return JNI_FALSE;
#endif
}

/**
 * Обновление размера кадра
 */
JNIEXPORT void JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeSetFrameSize(
    JNIEnv* env,
    jobject thiz,
    jint width,
    jint height
) {
#if LIBASS_AVAILABLE
    auto* ctx = getContext(env, thiz);
    if (ctx && ctx->renderer) {
        ctx->width = width;
        ctx->height = height;
        ass_set_frame_size(ctx->renderer, width, height);
        ass_set_storage_size(ctx->renderer, width, height);
        LOGI("Frame size updated: %dx%d", width, height);
    }
#endif
}

/**
 * Установка масштаба шрифтов
 */
JNIEXPORT void JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeSetFontScale(
    JNIEnv* env,
    jobject thiz,
    jfloat scale
) {
#if LIBASS_AVAILABLE
    auto* ctx = getContext(env, thiz);
    if (ctx && ctx->renderer) {
        ass_set_font_scale(ctx->renderer, scale);
        LOGI("Font scale set to: %.2f", scale);
    }
#endif
}

/**
 * Загрузка ASS/SSA контента
 */
JNIEXPORT jboolean JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeLoadTrack(
    JNIEnv* env,
    jobject thiz,
    jstring content
) {
#if LIBASS_AVAILABLE
    auto* ctx = getContext(env, thiz);
    if (!ctx || !ctx->library) {
        LOGE("ASS not initialized");
        return JNI_FALSE;
    }

    // Освободить предыдущий трек
    if (ctx->track) {
        ass_free_track(ctx->track);
        ctx->track = nullptr;
    }

    const char* data = env->GetStringUTFChars(content, nullptr);
    size_t len = strlen(data);

    ctx->track = ass_read_memory(ctx->library, const_cast<char*>(data), len, nullptr);
    env->ReleaseStringUTFChars(content, data);

    if (!ctx->track || ctx->track->n_events == 0) {
        LOGE("Failed to load ASS track");
        return JNI_FALSE;
    }

    LOGI("ASS track loaded: %d events", ctx->track->n_events);
    return JNI_TRUE;
#else
    return JNI_FALSE;
#endif
}

/**
 * Рендеринг кадра субтитров в Bitmap
 */
JNIEXPORT jlongArray JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeBoundaries(JNIEnv* env, jobject thiz) {
#if LIBASS_AVAILABLE
    auto* ctx = getContext(env, thiz);
    if (!ctx || !ctx->track) return env->NewLongArray(0);
    std::vector<jlong> times;
    for (int i = 0; i < ctx->track->n_events; ++i) {
        const auto& event = ctx->track->events[i];
        times.push_back(event.Start);
        times.push_back(event.Start + event.Duration);
    }
    std::sort(times.begin(), times.end());
    auto result = env->NewLongArray(times.size());
    if (result) env->SetLongArrayRegion(result, 0, times.size(), times.data());
    return result;
#else
    return env->NewLongArray(0);
#endif
}

JNIEXPORT jboolean JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeRender(
    JNIEnv* env,
    jobject thiz,
    jlong timeMs,
    jobject bitmap
) {
#if LIBASS_AVAILABLE
    auto* ctx = getContext(env, thiz);
    if (!ctx || !ctx->renderer || !ctx->track) {
        return JNI_FALSE;
    }

    int changed = 0;
    ASS_Image* img = ass_render_frame(ctx->renderer, ctx->track, timeMs, &changed);

    if (!changed) return JNI_FALSE;

    // Получаем информацию о bitmap
    AndroidBitmapInfo info;
    if (AndroidBitmap_getInfo(env, bitmap, &info) != ANDROID_BITMAP_RESULT_SUCCESS) {
        LOGE("Failed to get bitmap info");
        return JNI_FALSE;
    }

    // Проверяем формат
    if (info.format != ANDROID_BITMAP_FORMAT_RGBA_8888) {
        LOGE("Unsupported bitmap format: %d", info.format);
        return JNI_FALSE;
    }

    // Блокируем пиксели
    void* pixels;
    if (AndroidBitmap_lockPixels(env, bitmap, &pixels) != ANDROID_BITMAP_RESULT_SUCCESS) {
        LOGE("Failed to lock bitmap pixels");
        return JNI_FALSE;
    }

    // Очистить bitmap (прозрачный фон)
    memset(pixels, 0, info.stride * info.height);

    // Отрисовать все изображения субтитров
    while (img) {
        if (img->w > 0 && img->h > 0 && img->dst_x >= 0 && img->dst_y >= 0 &&
            int64_t(img->dst_x) + img->w <= info.width && int64_t(img->dst_y) + img->h <= info.height) {
            blend_image(
                static_cast<uint32_t*>(pixels),
                info.stride / 4,
                img
            );
        }
        img = img->next;
    }

    AndroidBitmap_unlockPixels(env, bitmap);

    return changed != 0 ? JNI_TRUE : JNI_FALSE;
#else
    return JNI_FALSE;
#endif
}

/**
 * Освобождение ресурсов
 */
JNIEXPORT void JNICALL
Java_com_letar_exoplayer_ass_AssSubtitleDecoder_nativeDestroy(
    JNIEnv* env,
    jobject thiz
) {
#if LIBASS_AVAILABLE
    auto* ctx = getContext(env, thiz);
    if (ctx) {
        if (ctx->track) {
            ass_free_track(ctx->track);
        }
        if (ctx->renderer) {
            ass_renderer_done(ctx->renderer);
        }
        if (ctx->library) {
            ass_library_done(ctx->library);
        }
        delete ctx;
        env->SetLongField(thiz, handleField(env, thiz), 0);
        LOGI("ASS destroyed");
    }
#endif
}

} // extern "C"
