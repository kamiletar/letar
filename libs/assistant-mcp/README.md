# @letar/assistant-mcp

Фабрика MCP-сервера локального помощника Letar.

```typescript
import { createAssistantMcpServer } from '@letar/assistant-mcp'

const server = createAssistantMcpServer()
```

## API

`createAssistantMcpServer({ getStatus })` возвращает сервер `letar-assistant`.
`getStatus` читает состояние из памяти провайдера. Без провайдера `assistant_status`
возвращает `unavailable`. Инструмент принимает пустой объект и отдаёт JSON с полями
`status`, `data`, `sources` и `truncated`. Чтение состояния не запускает модель.

## Команды

```bash
nx test assistant-mcp
nx lint assistant-mcp
nx typecheck:tsgo assistant-mcp
```

## Подключение к приложению

Обязательное — одно: добавь `@letar/assistant-mcp` в реальные `dependencies` приложения
(`workspace:*`) и запусти `bun install` — только так bun создаст симлинк в его
`node_modules/@letar/assistant-mcp`, без которого не резолвится `typecheck:tsgo`/vitest.
`nx.implicitDependencies` — необязательный резервный канал, не замена `dependencies`.

Когда дополнительно нужны `paths` в его `tsconfig.json` и почему `nx sync` здесь не поможет —
[libs.md](/.claude/rules/libs.md#подключение-к-приложению).
