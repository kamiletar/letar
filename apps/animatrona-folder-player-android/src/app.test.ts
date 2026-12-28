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
