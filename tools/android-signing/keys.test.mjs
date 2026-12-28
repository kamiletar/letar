import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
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

test('Каждый ABI приложений получает проверенную сборку libass', () => {
  const dir = join(root, 'libs/exoplayer-ass')
  const hashes = JSON.parse(readFileSync(join(dir, 'native/sha256.json'), 'utf8'))
  const gradle = readFileSync(join(dir, 'android/build.gradle.kts'), 'utf8')
  for (const [abi, machine] of [['arm64-v8a', 183], ['armeabi-v7a', 40], ['x86_64', 62]]) {
    assert.ok(gradle.includes('"' + abi + '"'))
    const data = readFileSync(join(dir, 'android/src/main/jniLibs', abi, 'libass.so'))
    assert.equal(data.readUInt16LE(18), machine)
    assert.equal(data.includes('Letar-test-relink'), false)
    assert.equal(createHash('sha256').update(data).digest('hex'), hashes[abi])
  }
  assert.ok(readFileSync(join(root, 'tools/android-signing/keys.ps1'), 'utf8').includes('verify-ass.ps1'))
})
