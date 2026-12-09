import { execFile, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { sshArgs } from './vps.mjs'

const execute = promisify(execFile)

export function tunnelArgs(profile, interactive, localPort, remotePort) {
  const args = sshArgs(profile, interactive, { forwarding: true })
  return [
    '-N',
    '-L',
    `127.0.0.1:${localPort}:127.0.0.1:${remotePort}`,
    '-o',
    'ExitOnForwardFailure=yes',
    '-o',
    'GatewayPorts=no',
    '-o',
    'ForkAfterAuthentication=no',
    '-o',
    'Tunnel=no',
    ...args,
  ]
}

async function availablePort(port) {
  const server = createServer()
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  const allocated = server.address().port
  await new Promise((resolve) => server.close(resolve))
  return allocated
}

export async function openPreview(manifest, profile, options, status, print, ssh = { execute, spawn }) {
  if (profile.environment !== 'preview' || profile.access.mode !== 'tunnel') {
    throw new Error('SSH-превью доступно для закрытого preview-профиля.')
  }
  const server = /^127\.0\.0\.1:([1-9][0-9]{0,4})$/.exec(status.address ?? '')
  if (!server || !status.active || status.health !== 'healthy') {
    throw new Error('Нет здорового активного выпуска для SSH-превью.')
  }
  const port = await availablePort(options.localPort ?? 0)
  const args = tunnelArgs(profile, options.interactive, port, server[1])
  const { stdout } = await ssh.execute('ssh', ['-G', ...args], { windowsHide: true })
  if (
    (stdout.match(/^localforward /gm) ?? []).length !== 1
    || /^(remoteforward|dynamicforward) /m.test(stdout)
  ) {
    throw new Error('Для preview выбери SSH-настройки без дополнительных переадресаций.')
  }
  const child = ssh.spawn('ssh', args, { stdio: 'inherit', windowsHide: true })
  let closed = false
  let interrupted = false
  const completion = new Promise((resolve) => {
    child.once('error', () => {
      closed = true
      resolve(1)
    })
    child.once('close', (code) => {
      closed = true
      resolve(code)
    })
  })
  const stop = () => {
    interrupted = true
    child.kill()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    const url = `http://127.0.0.1:${port}`
    const health = new URL(manifest.healthPath, url)
    if (health.origin !== url) { throw new Error('Путь проверки должен относиться к превью.') }
    const deadline = Date.now() + 45_000
    while (!closed && Date.now() < deadline) {
      const response = await fetch(health, { signal: AbortSignal.timeout(1000), redirect: 'error' }).catch(() =>
        undefined
      )
      if (response?.ok && !closed) {
        await response.body?.cancel()
        print(`Превью: ${url}\nТуннель открыт в этом терминале. Ctrl+C закрывает превью.`)
        const code = await completion
        if (code && !interrupted) { throw new Error('SSH-туннель прервался.') }
        return
      }
      await response?.body?.cancel()
      await delay(250)
    }
    if (!interrupted) { throw new Error('SSH-превью недоступно. Проверь локальный порт и разрешение переадресации.') }
  } finally {
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    if (!closed) {
      child.kill()
      await completion
    }
  }
}
