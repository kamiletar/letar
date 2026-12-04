import { describe, expect, it, vi } from 'vitest'
import { assessHost, inspectVps, sshArgs } from './files/vps.mjs'

const profile = {
  schemaVersion: 1,
  projectId: 'portfolio',
  environment: 'preview',
  ssh: {
    host: 'vps.example.test',
    user: 'ubuntu',
    port: 2222,
    identity: 'file',
    identityFile: 'C:/keys/Test Identity',
  },
  access: { mode: 'tunnel', proxy: 'none' },
  database: 'none',
}

const clean = {
  os: 'ubuntu',
  osVersion: '24.04',
  architecture: 'x86_64',
  systemd: 'yes',
  sudo: 'sudo',
  workspace: '/home/ubuntu/.local/share/letar/portfolio-preview',
  workspaceStatus: 'available',
  freeKiB: 10_000_000,
  dockerFreeKiB: 10_000_000,
  docker: 'missing',
  dockerAccess: 'none',
  compose: 'missing',
  composeProject: 'unknown',
  port: 'auto',
}

function report(check: typeof clean) {
  return 'LETAR_VPS_V1\n'
    + Object.entries(check).map(([field, value]) => `${field}\t${value}\n`).join('')
    + 'LETAR_VPS_END\n'
}

describe('проверка VPS', () => {
  it('использует штатную проверку host key и передаёт аргументы SSH отдельно', async () => {
    const execute = vi.fn(async (_args: string[], _script: string) => ({ code: 0, stdout: report(clean) }))
    const check = await inspectVps(profile, { port: 3001 }, execute)
    expect(check.changes).toEqual(['install-docker', 'create-workspace'])
    expect(check.ready).toBe(false)
    expect(check.canBootstrap).toBe(true)
    const [args, script] = execute.mock.calls[0]
    expect(args).toContain('StrictHostKeyChecking=yes')
    expect(args).toContain('BatchMode=yes')
    expect(args.slice(args.indexOf('-i'), args.indexOf('-i') + 2)).toEqual(['-i', 'C:/keys/Test Identity'])
    expect(args.slice(-5)).toEqual(['check', 'portfolio-preview', '3001', 'skip', 'skip'])
    expect(script).toContain('inspect_host')
    expect(sshArgs(profile, true)).toContain('StrictHostKeyChecking=ask')
    expect(sshArgs(profile, true)).toContain('BatchMode=no')
    await expect(inspectVps(profile, { port: '3000; id' }, execute)).rejects.toThrow('Порт приложения')
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it('возвращает пути восстановления при ошибках доступа и ограничениях сервера', async () => {
    const errors = assessHost({ ...clean, architecture: 'aarch64', sudo: 'none', port: 'occupied', freeKiB: 99 })
    expect(errors.canBootstrap).toBe(false)
    expect(errors.issues.join('\n')).toMatch(
      /Ubuntu 24\.04 amd64[\s\S]*свободного места[\s\S]*Порт занят[\s\S]*sudo -n/,
    )
    await expect(inspectVps(profile, {}, async () => ({ code: 255, stdout: '' }))).rejects.toThrow('отпечаток')
    await expect(inspectVps(profile, {}, async () => ({ code: 0, stdout: 'partial' }))).rejects.toThrow('полный отчёт')
  })

  it('отдельно подтверждает изменения и принимает уже настроенный проект', async () => {
    const configured = {
      ...clean,
      workspaceStatus: 'owned',
      docker: 'ready',
      dockerAccess: 'sudo',
      compose: '5.7.0',
      composeProject: 'owned',
      port: 'owned',
    }
    const execute = vi.fn(async (_args: string[]) => ({ code: 0, stdout: report(configured) }))
    const check = await inspectVps(profile, { bootstrap: ['install-docker', 'create-workspace'] }, execute)
    expect(execute.mock.calls[0][0].slice(-5)).toEqual(['bootstrap', 'portfolio-preview', '0', 'install', 'skip'])
    expect(check).toMatchObject({ ready: true, canBootstrap: true, changes: [], issues: [] })
  })
})
