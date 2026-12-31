const { test } = require('node:test')
const assert = require('node:assert/strict')
const { shouldSign, localBuild } = require('./letar-sign.cjs')

test('подпись только в локальной сборке без внешнего сертификата', () => {
  assert(localBuild({}, 'win32'))
  for (const key of ['CI', 'CSC_LINK', 'WIN_CSC_LINK', 'LETAR_SKIP_LOCAL_SIGN']) {
    assert(!localBuild({ [key]: '1' }, 'win32'))
  }
  assert(!localBuild({}, 'linux'))
})

test('подписываем приложение и дистрибутивы, исключаем сторонние программы', () => {
  for (const file of ['dist/Setup.exe', 'dist/My portable.exe', 'dist/win-unpacked/My.exe']) {
    assert(shouldSign(file, 'My'))
  }
  for (
    const file of [
      'dist/win-unpacked/resources/kubo.exe',
      'dist/win-unpacked/vendor.exe',
      'dist/other.dll',
      'src/My.exe',
    ]
  ) {
    assert(!shouldSign(file, 'My'))
  }
})
