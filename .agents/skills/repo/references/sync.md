# Изолированная синхронизация

1. **Допуск.** Подтверди отсутствие уникальных данных и конфликтов резервов в обоих каталогах.
   Если все условия разблокировки выполнены, для `blocked` запусти
   `bun scripts/tasks.mjs unblock <ID>`. Повтори `show`, проверь владельца перед стартом.
2. **Исходный снимок.** Запиши статус, сохрани оба каталога и вывод общего
   `bun scripts/sync-agent-skills.ts --check`. В общем дереве допустим только этот режим.
3. **Изоляция и повтор.** По пункту 4 раздела «Обновление навыков» в `tasks/README.md`
   перенеси скрипт и полные каталоги с сохранением путей в новую копию.
   Синхронизируй, проверь, сохрани первое зеркало. Повтори обе команды.
   Сравни первое зеркало с результатом повтора, требуй код 0.
4. **Перенос.** Повторно сверь резервы, статус и содержимое обоих каталогов со снимком.
   При любом изменении остановись. Перенеси только проверенные изменения зеркала своего навыка.
5. **Итог.** Повтори общий `--check`, отдели чужие расхождения от своих. Если остались
   чужие, сообщи результат только для своей области. Сверь список путей до коммита
   и `git show --stat HEAD` после него.

Для шагов 2–3 запусти из корня в PowerShell. Переменная `$name` содержит имя навыка из
карточки. Каталог `original` остаётся снимком. Код не переносит результат в общее дерево.

```powershell
$ErrorActionPreference = 'Stop'
if ($name -cnotmatch '^[a-z0-9-]+$') { throw 'Проверь имя навыка' }
$dir = ".claude/artifacts/skills-$([guid]::NewGuid())"
New-Item -ItemType Directory "$dir/work/scripts" | Out-Null
Copy-Item scripts/sync-agent-skills.ts "$dir/work/scripts"
git status --short -uall -- ".agents/skills/$name" ".claude/skills/$name" |
  Set-Content "$dir/status.txt"
bun scripts/sync-agent-skills.ts --check 2>&1 | Tee-Object "$dir/before.txt"
foreach ($side in '.agents', '.claude') {
  $parent = "$side/skills"
  New-Item -ItemType Directory "$dir/original/$parent", "$dir/work/$parent" | Out-Null
  Copy-Item "$parent/$name" "$dir/original/$parent" -Recurse
  Copy-Item "$dir/original/$parent/$name" "$dir/work/$parent" -Recurse
}
Push-Location "$dir/work"
try {
  foreach ($pass in 1, 2) {
    bun scripts/sync-agent-skills.ts
    if ($LASTEXITCODE) { throw 'Ошибка синхронизации' }
    bun scripts/sync-agent-skills.ts --check
    if ($LASTEXITCODE) { throw 'Копия отличается' }
    if ($pass -eq 1) { Copy-Item ".claude/skills/$name" ../first -Recurse }
  }
  git diff --no-index --exit-code --stat ../first ".claude/skills/$name"
  if ($LASTEXITCODE) { throw 'Повтор требует проверки' }
} finally {
  Pop-Location
}
```
