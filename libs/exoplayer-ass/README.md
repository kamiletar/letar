# @letar/exoplayer-ass

Нативный модуль для рендеринга ASS/SSA субтитров в React Native через libass и JNI.

## Архитектура

```
┌─────────────────────────────────────┐
│         ExoPlayer (видео)           │
├─────────────────────────────────────┤
│     AssSubtitleDecoder (Kotlin)     │  ← Кастомный декодер
│              ↓ JNI                  │
│     libass (C) → Bitmap             │  ← Нативный рендеринг
├─────────────────────────────────────┤
│   NativeAssView (React Native)      │  ← Отображение
└─────────────────────────────────────┘
```

## Использование

```tsx
import { NativeAssView } from '@letar/exoplayer-ass'

<Video onProgress={({ currentTime }) => setTime(currentTime * 1000)} />
<NativeAssView
  assContent={assFileContent}
  currentTimeMs={time}
  videoWidth={1920}
  videoHeight={1080}
  style={StyleSheet.absoluteFill}
  pointerEvents="none"
/>
```

## Сборка нативных библиотек

Player, Mobile и TV используют [общую сборку libass](native/README.md) и JNI-мост Media3.

## Структура файлов

```
libs/exoplayer-ass/
├── android/
│   ├── src/main/
│   │   ├── java/com/letar/exoplayer/ass/
│   │   │   ├── AssSubtitleDecoder.kt    # JNI обёртка
│   │   │   ├── AssSubtitleView.kt       # Native View
│   │   │   └── AssPackage.kt            # React Native package
│   │   ├── cpp/
│   │   │   ├── ass-bridge.cpp           # JNI мост к libass
│   │   │   └── CMakeLists.txt
│   │   └── jniLibs/
│   │       ├── arm64-v8a/               # 64-bit ARM библиотеки
│   │       ├── x86_64/                  # 64-bit x86 библиотеки
│   │       └── armeabi-v7a/             # 32-bit ARM библиотеки
│   └── build.gradle.kts
├── src/
│   ├── index.tsx                        # React Native компонент
│   └── types.ts
└── package.json
```

## API

### NativeAssView Props

| Prop            | Type      | Description                                    |
| --------------- | --------- | ---------------------------------------------- |
| `assContent`    | `string`  | Содержимое ASS/SSA файла                       |
| `currentTimeMs` | `number`  | Текущее время видео в миллисекундах            |
| `videoWidth`    | `number`  | Ширина видео (для корректного масштабирования) |
| `videoHeight`   | `number`  | Высота видео                                   |
| `fontDir`       | `string?` | Путь к директории с кастомными шрифтами        |

## Производительность

- Рендеринг субтитров ~1-5ms на кадр
- Bitmap кэшируется когда субтитры не меняются
- GPU-ускорение через OpenGL (опционально)
