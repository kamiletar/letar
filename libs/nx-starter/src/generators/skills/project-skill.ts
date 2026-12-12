import { createHash } from 'node:crypto'

export function projectSkillName(project: string) {
  const base = `project-${project.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`
  return base.length <= 64
    ? base
    : `${base.slice(0, 55)}-${createHash('sha256').update(project).digest('hex').slice(0, 8)}`
}

export function claudeProjectSkill(name: string) {
  return `---
name: ${name}
description: Используй для работы над проектом ${name.slice('project-'.length)} и обновления его правил.
---

Открой и выполни [общий навык проекта](../../../.agents/skills/${name}/SKILL.md).
Ссылки внутри разрешай от его каталога. Дополняй общий навык в репозитории проекта.
`
}

export function workspaceProjectSkill(root: string, name: string) {
  return `---
name: ${name}
description: Используй для работы над проектом ${name.slice('project-'.length)} в этом workspace.
---

# Работа над проектом

1. Из корня workspace прочитай \`AGENTS.md\` и общие правила, на которые он ссылается.
2. Открой \`${root}/AGENTS.md\` и \`${root}/.agents/skills/${name}/SKILL.md\`, если они есть.
   Используй правила и ссылки проекта. Если навык есть только в \`.claude/skills/\` проекта,
   прочитай его оттуда. Если инструкции проекта отсутствуют, начни с его README и \`project.json\`.
3. Из корня workspace запускай targets выбранного проекта по его \`project.json\`.
`
}
