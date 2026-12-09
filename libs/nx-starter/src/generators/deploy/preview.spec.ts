import { describe, expect, it } from 'vitest'
import { openPreview, tunnelArgs } from './files/preview.mjs'
import { deploymentPort } from './files/vps.mjs'

const profile = {
  schemaVersion: 1,
  projectId: 'portfolio',
  environment: 'preview',
  ssh: { host: 'vps.example.test', user: 'ubuntu', port: 22, identity: 'agent' },
  access: { mode: 'tunnel', proxy: 'none' },
  database: 'none',
}

describe('адрес приложения', () => {
  it('использует SSH с привязкой к loopback с обеих сторон', () => {
    const args = tunnelArgs(profile, false, 45000, 32768)
    expect(args).toContain('127.0.0.1:45000:127.0.0.1:32768')
    expect(args).toContain('GatewayPorts=no')
    expect(args).toContain('ExitOnForwardFailure=yes')
    expect(args).toContain('StrictHostKeyChecking=yes')
  })

  it('отказывает в открытии туннеля для неготового релиза', async () => {
    await expect(openPreview({ healthPath: '/health' }, profile, {}, { active: null }, () => {}))
      .rejects.toThrow('Нет здорового активного выпуска')
  })

  it('подбирает постоянный production-порт на проект или использует явно заданный', () => {
    const production = { ...profile, environment: 'production' }
    expect(deploymentPort(production)).toBe(deploymentPort(production, '0'))
    expect(deploymentPort(production, '32001')).toBe(32001)
    expect(deploymentPort(production)).not.toBe(deploymentPort({ ...production, projectId: 'blog' }))
    expect(deploymentPort(profile)).toBe(0)
  })
})
