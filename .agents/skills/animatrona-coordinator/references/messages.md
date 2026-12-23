# Уведомление координатора

После значимого изменения вызови `send_message` в проекте `c-web-letar`.
Передай `sender_name` текущего агента и на Rust его `sender_token` из защищённого хранилища.
Токен не включай в текст или отчёт. Адресат `to: ["animatrona-coordinator-dev"]`,
`topic: "animatrona-change"`, `thread_id: "cascade-<идентификатор изменения>"`.
Сохрани эту цепочку для задач и ответов. В теме кратко назови изменение.
В теле укажи приложение, тип изменения, файлы, описание и совместимость по образцу ниже.

## Протокол сообщений

### Входящее уведомление (от рабочего агента)

```markdown
Topic: animatrona-change
Subject: change: <краткое описание>
Body:
app: animatrona-tracker
type: api-change | schema-change | type-change | ipfs-change | ui-change
files: src/app/api/anime/route.ts, src/types/anime.ts
description: Добавил поле duration в API ответ и тип PublishedAnime
breaking: true
```

### Исходящая задача (рабочему агенту)

Используй `thread_id` = `"cascade-<описание>"` для всех сообщений одного каскада — это позволяет позже вызвать `summarize_thread` и увидеть статус.

```markdown
Topic: animatrona-task
Subject: task: <что нужно сделать>
Thread_id: cascade-duration-field
Importance: high
Ack_required: true
Body:

## Задача от координатора

**Источник:** animatrona-tracker (агент: <имя>)
**Изменение:** Добавлено поле `duration: number` (секунды) в тип `PublishedAnime`

### Что нужно сделать

1. В `src/app/_components/anime-card.tsx` — добавить отображение длительности
2. Формат: `mm:ss` (используй `Math.floor(duration / 60)` и `duration % 60`)
3. Показывать рядом с количеством эпизодов

### Контекст

Тип `PublishedAnime` из `@letar/animatrona-types` уже обновлён.
Поле опциональное (`duration?: number`), проверяй на undefined.

### Связанные файлы (для справки)

- `libs/animatrona-types/src/published-library.ts` — определение типа
- `apps/animatrona-tracker/src/app/api/anime/route.ts` — API источник
```

### Статус каскада (как проверить)

```
summarize_thread(
  project_key: "c-web-letar",
  thread_id: "cascade-duration-field"
)
```

### Broadcast статуса

```markdown
Topic: animatrona-status
Subject: status: <название изменения>
Body:

## Каскадное изменение: duration field

| Приложение         | Статус               | Агент        |
| ------------------ | -------------------- | ------------ |
| animatrona-tracker | ✅ Источник          | TrackerAgent |
| animatrona         | ⏳ Задача отправлена | DesktopAgent |
| animatrona-mobile  | ⏳ Задача отправлена | MobileAgent  |
| animatrona-tv      | ❌ Агент не запущен  | —            |
```
