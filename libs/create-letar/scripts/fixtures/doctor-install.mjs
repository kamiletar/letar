import childProcess from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'

const execFileSync = childProcess.execFileSync
childProcess.execFileSync = (command, args, options) => {
  if (command === 'bun' && args[0] === '--version' && process.env.LETAR_TEST_BUN_VERSION) {
    return process.env.LETAR_TEST_BUN_VERSION + '\n'
  }
  // Первый bun install выполняется в staging. Прерываем только установку после переноса проекта.
  if (command === 'bun' && args[0] === 'install' && options?.cwd === process.env.LETAR_TEST_FAIL_INSTALL) {
    throw new Error('Имитируем сбой установки в конечном каталоге')
  }
  return execFileSync(command, args, options)
}
syncBuiltinESMExports()
