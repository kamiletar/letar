import { expect, test } from 'bun:test'
import { matchingRules, nestedInstructions } from './agent-rules.mjs'

test('новые файлы получают инструкции предков по порядку и без дублей', () => {
  expect(nestedInstructions(['apps/animatrona/renderer/new.ts', 'apps\\animatrona\\foo.ts', 'libs/forms/new.ts']))
    .toEqual([
      'apps/animatrona/AGENTS.md',
      'libs/forms/AGENTS.md',
    ])
  expect(nestedInstructions(['../outside/file', 'AGENTS.md'])).toEqual([])
})

test('общие правила действуют без пути, профильные выбираются до создания файла', () => {
  const common = matchingRules([])
  expect(common).toContain('agent-mail.md')
  expect(common).toContain('security.md')
  expect(common).not.toContain('testing.md')
  const files = matchingRules(['apps/example/src/new.test.tsx', 'libs/demo/src/file.spec.ts'])
  expect(files).toContain('testing.md')
  expect(files).toContain('libs.md')
  expect(files).not.toContain('animatrona.md')
  expect(new Set(files).size).toBe(files.length)
})

test('пути Windows, корневые файлы и несколько правил на один путь', () => {
  const rules = matchingRules(['apps\\example\\src\\proxy.ts', 'deploy-affected.sh'])
  expect(rules).toContain('auth.md')
  expect(rules).toContain('proxy-migration.md')
  expect(rules).toContain('deployment.md')
  expect(matchingRules(['apps/demo/src/app/api/foo/route.ts'])).toContain('api-routes.md')
  expect(matchingRules(['apps/demo/src/form.tsx'])).toContain('forms.md')
  expect(matchingRules(['apps/demo/Dockerfile.production'])).toContain('deployment.md')
})

test('маски проекта охватывают профильные области без существующих файлов', () => {
  const cases = {
    'apps/animatrona/main/main.ts': ['electron', 'animatrona', 'animatrona-db'],
    'apps/dashboard/src/app/page.tsx': ['dashboard', 'nextjs-apps', 'components', 'performance'],
    'apps/mandala/src/app/api/images/route.ts': ['mandala', 'api-routes', 'image-management'],
    'apps/driving-school/src/_actions/auth.action.ts': ['driving-school', 'auth', 'server-actions'],
    'apps/studio/src/_hooks/useData.ts': ['studio-business-context', 'data-fetching'],
    'libs/demo/schema.zmodel': ['database', 'libs'],
    'apps/demo/src/_components/new-form.tsx': ['form-delegation', 'forms'],
    'apps/demo/src/proxy.ts': ['proxy-migration'],
    'libs/demo/src/item.test.tsx': ['testing'],
    'apps/demo/Dockerfile.production': ['deployment'],
  }
  for (const [file, names] of Object.entries(cases)) {
    const matches = matchingRules([file])
    for (const name of names) {
      expect(matches).toContain(name + '.md')
      expect(matchingRules([])).not.toContain(name + '.md')
    }
  }
})
