import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
test('для запуска не нужен сетевой доступ', () => {
  expect(readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8')).toContain(
    'android.permission.INTERNET" tools:node="remove"',
  )
})

test('У плеера отдельный пакет и полноцветный значок без прозрачности', () => {
  const xml = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8')
  expect(xml).toContain('android:icon="@mipmap/ic_launcher"')
  expect(readFileSync('android/app/build.gradle', 'utf8')).toContain('applicationId "com.letar.animatrona.player"')
  const png = readFileSync('rustore/icon.png')
  expect([png.readUInt32BE(16), png.readUInt32BE(20), png[25]]).toEqual([512, 512, 2])
  expect(png.length).toBeLessThan(3 * 1024 * 1024)
})

test('Релиз собирается без кэша Nx и без подмены подписи отладочной', () => {
  const target = JSON.parse(readFileSync('project.json', 'utf8')).targets['apk-release']
  expect(target?.cache).toBe(false)
  expect(target?.options.command).toContain('keys.ps1 -Action Build -App player')
  expect(target?.options.command).toContain('&& bun apps/animatrona-folder-player-android/scripts/verify-apk.mjs')
  const gradle = readFileSync('../../tools/android-signing/release.gradle', 'utf8')
  expect(gradle).toContain('signingConfig signingConfigs.release')
  expect(gradle).not.toContain('signingConfigs.debug')
})
