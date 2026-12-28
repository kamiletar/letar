import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

const root = join(import.meta.dirname, '../..')
for (
  const [name, target] of [['folder-player-android', 'apk-release'], ['mobile', 'build-android-release'], [
    'tv',
    'build-android-release',
  ]]
) {
  test('Изолированная подпись ' + name, () => {
    const file = (p) => readFileSync(join(root, 'apps/animatrona-' + name, p), 'utf8')
    const gradle = file('android/app/build.gradle')
    assert.ok(!/UPLOAD_(STORE|KEY)_PASSWORD/.test(file('android/gradle.properties')))
    assert.ok(gradle.includes('tools/android-signing/release.gradle'))
    const release = JSON.parse(file('project.json')).targets[target]
    assert.equal(release.cache, false)
    assert.ok(release.options.command.includes('keys.ps1'))
  })
}
