import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { verifyReleaseInventory } from './release-inventory.mjs'

const packageName = 'com.letar.animatrona.player'

/** Проверяем двоичный манифест после объединения с библиотеками и упаковки. */
export function verifyManifest(tree) {
  const elements = tree.split(/^\s*E: /m).slice(1)
  const app = elements.find((e) => e.startsWith('application '))
  if (
    !elements[0]?.startsWith('manifest ') || !elements[0].includes('A: package="' + packageName + '"')
    || !app || !elements.some((e) => e.startsWith('activity '))
  ) { throw Error('Неполный манифест или другой пакет') }
  if (!/A: android:allowBackup\(0x[\da-f]+\)=\(type 0x12\)0x0\s*$/m.test(app)) {
    throw Error('Не отключено резервное копирование')
  }
  if (
    app.includes('android:debuggable') && !/A: android:debuggable\(0x[\da-f]+\)=\(type 0x12\)0x0\s*$/m.test(app)
  ) { throw Error('Включена отладка') }
  const picker = elements.find((e) =>
    e.startsWith('activity ') && e.includes('"' + packageName + '.FolderPickerActivity"')
  )
  if (!picker || !/A: android:exported\(0x[\da-f]+\)=\(type 0x12\)0x0\s*$/m.test(picker)) {
    throw Error('Не подтверждена изоляция экрана выбора папки')
  }
  for (const element of elements.filter((e) => e.startsWith('uses-permission'))) {
    const name = element.match(/A: android:name\(0x[\da-f]+\)="([^"]+)"/)?.[1]
    if (name !== packageName + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION') {
      throw Error('Неожиданное разрешение APK — ' + (name ?? 'имя не прочитано'))
    }
  }
}

if (import.meta.main) {
  const android = join(import.meta.dirname, '../android')
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
  const version = readFileSync(join(android, 'build.gradle'), 'utf8').match(/buildToolsVersion\s*=\s*"([\d.]+)"/)?.[1]
  if (!sdk || !version) { throw Error('Не найден Android SDK или версия Build Tools') }
  const tool = join(sdk, 'build-tools', version, process.platform === 'win32' ? 'aapt.exe' : 'aapt')
  const apk = join(android, 'app/build/outputs/apk/release/app-release.apk')
  verifyManifest(execFileSync(tool, ['dump', 'xmltree', apk, 'AndroidManifest.xml'], { encoding: 'utf8' }))
  const inventory = verifyReleaseInventory(join(android, 'app/build'))
  console.log('Проверены уведомления Android и Metro', inventory)
  process.stdout.write('Разрешения и параметры release APK проверены.\n')
}
