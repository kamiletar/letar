import { strictEqual } from 'node:assert'
import { test } from 'node:test'
import { directPlatform, releaseVersion } from '../src/lib/platform'

test('Отображаем версию без префикса продукта', () => {
  strictEqual(releaseVersion('animatrona-v0.57.3'), '0.57.3')
  strictEqual(releaseVersion('animatrona-folder-player-v1.2.3-beta'), '1.2.3-beta')
  strictEqual(releaseVersion('v1.0'), '1.0')
  strictEqual(releaseVersion('video'), 'video')
})

test('Прямая загрузка только при однозначном выборе установщика', () => {
  strictEqual(directPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'windows')
  strictEqual(directPlatform('Mozilla/5.0 (X11; Linux x86_64)'), 'linux')
  for (const ua of ['Linux; Android 15', 'Macintosh; Intel Mac OS X', 'iPhone like Mac OS X', 'Linux armv8l', '']) {
    strictEqual(directPlatform(ua), null)
  }
})
