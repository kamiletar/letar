# LT-110. Сравнение Sharp, Go и Rust

Стенд запускается в Linux-контейнере с двумя CPU и лимитом 1400 МиБ. PowerShell 7
подготавливает контекст сборки в `.claude/artifacts/lt110/context-v1`. Он извлекает реальный
обработчик Mandala и два его модуля из зафиксированного коммита, меняет локальный импорт
и добавляет замер вокруг вызова Sharp.

```powershell
$context = & ./scripts/research/lt-110/prepare.ps1
$artifacts = Split-Path $context
docker build -t letar-lt110 $context
docker run --rm --cpus=2 --memory=1400m --mount "type=bind,source=$artifacts,target=/out" letar-lt110 sh -ec '
  nx run og-image-research:build
  node fixtures.mjs
  cp -r uploads /out/
  cp -r uploads .next/standalone/
  node bench.mjs > /out/standalone.ndjson
  go test ./app/api/og-go -run "^$" -bench BenchmarkJPEG -benchtime=25x -count=3 \
    -cpuprofile=/out/go.cpu.pprof -memprofile=/out/go.heap.pprof
  go tool pprof -top /out/go.cpu.pprof
  go tool pprof -alloc_space -top /out/go.heap.pprof
'
docker run --rm --cpus=2 --memory=1400m --mount "type=bind,source=$context/rust,target=/src,readonly" `
  --mount "type=bind,source=$artifacts/uploads,target=/uploads,readonly" `
  rust:1.94.1-slim-bookworm@sha256:cf9dd0ec73e75f827fe59123fff9dc65af1a1c8363c3c31ee8d7f8ad0b6a5fb2 sh -ec '
    cargo build --locked --release --manifest-path /src/Cargo.toml --target-dir /tmp/kernel
    /tmp/kernel/release/lt110-image-kernel /uploads/large.jpg
  '
```

Для контрольного запуска Switchyard соберите бинарник из каталога
`packages/next/src/server/switchyard` тега `v16.5.0` в Linux с `CGO_ENABLED=0 go build -o switchyard .`.
Смонтируйте его с разрешением на запуск внутрь стенда, задайте
`__NEXT_EXPERIMENTAL_SWITCHYARD_BINARY` абсолютным путём к бинарнику внутри контейнера
и выполните `node bench.mjs --switchyard` после `nx run og-image-research:build` и
`node fixtures.mjs`. Скрипт проверяет JS-маршрут, Go-маршрут и две ветки TS Proxy
с синтетической cookie. [Исходники Switchyard](https://github.com/vercel/next.js/tree/v16.5.0/packages/next/src/server/switchyard)

Три серии по 100 запросов к каждому обработчику при четырёх одновременных запросах.
В каждой серии запускается свежий сервер, прогревается код и проверяются размеры
JPEG. Клиент читает тело целиком. `Server-Timing` для Node охватывает работу
Sharp от передачи пути до готового буфера, для Go включает чтение файла,
декодирование, ресайз и кодирование. Оба используют прогретый файловый кэш Linux.
CPU и пик RSS охватывают процессы сервера, включая Go-потомков. Суммарный RSS
может дважды учитывать общие страницы. CPU% может превышать 100% на двух ядрах.

Фикстуры синтетические и детерминированные. Размеры результата и JPEG quality
одинаковые, фильтры, кодеки и байты различаются. Go- и Rust-версии реализуют
ядро для стенда с фиксированными входами. Данные и конфигурация боевой Mandala
для прогона не требуются.
