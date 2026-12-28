import { expect, test } from 'bun:test'
import { verifyManifest } from '../scripts/verify-apk.mjs'

const tree = `E: manifest (line=2)
  A: package="com.letar.animatrona.player"
  E: uses-permission (line=5)
    A: android:name(0x01010003)="com.letar.animatrona.player.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"
  E: application (line=9)
    A: android:allowBackup(0x01010280)=(type 0x12)0x0
    E: activity (line=11)
      A: android:name(0x01010003)="com.letar.animatrona.player.MainActivity"
    E: activity (line=14)
      A: android:name(0x01010003)="com.letar.animatrona.player.FolderPickerActivity"
      A: android:exported(0x01010010)=(type 0x12)0x0`

test('APK допускает только внутреннее разрешение AndroidX', () => {
  expect(() => verifyManifest(tree)).not.toThrow()
  for (const tag of ['uses-permission', 'uses-permission-sdk-23']) {
    for (const permission of ['INTERNET', 'READ_MEDIA_VIDEO', 'MANAGE_EXTERNAL_STORAGE', 'RECORD_AUDIO']) {
      expect(() =>
        verifyManifest(
          tree + `\n  E: ${tag} (line=21)\n    A: android:name(0x01010003)="android.permission.${permission}"`,
        )
      ).toThrow()
    }
  }
})

test('APK без явного запрета бэкапа, debug и неполный вывод останавливают выпуск', () => {
  for (
    const bad of [
      '',
      tree.replace('0x0\n', '0xffffffff\n'),
      tree.replace('allowBackup', 'other'),
      tree.replace('    E: activity', '    A: android:debuggable(0x0101000f)=(type 0x12)0xffffffff\n    E: activity'),
      tree + '\n  E: uses-permission (line=30)',
    ]
  ) {
    expect(() => verifyManifest(bad)).toThrow()
  }
})

test('Внутренний экран выбора папки недоступен другим приложениям', () => {
  expect(() => verifyManifest(tree.replace('android:exported', 'android:other'))).toThrow()
  expect(() => verifyManifest(tree.replace(/0x0$/, '0xffffffff'))).toThrow()
})
