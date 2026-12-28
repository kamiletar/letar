import { describe, expect, it } from 'vitest'
import {
  APP_PORTS,
  BUILD_ON_S1_APPS,
  E2E_GATED_APPS,
  getAppPort,
  getCurrentServer,
  getServerForApp,
  isBuiltOnS1,
  resolveDeployServer,
  SERVER_APPS,
} from './index'

describe('E2E_GATED_APPS', () => {
  it('содержит ровно приложения с подтверждённой staging-e2e инфрой (2026-09-22, PLAN-INFRA.md §18.7)', () => {
    expect(E2E_GATED_APPS).toEqual([
      'archetest',
      'dsperevod',
      'svoichuzhie',
      'aboi',
      'aprel8008',
      'studio',
      'auth-hub',
      'grandslamcup',
      'time',
      'aira-web',
      'domwellbes',
      'kami',
      'form-example',
      'driving-school',
      'mandala',
      'pravda',
    ])
  })

  it('каждое gated приложение известно SERVER_APPS (не опечатка в имени)', () => {
    for (const app of E2E_GATED_APPS) {
      expect(SERVER_APPS[app]).toBeDefined()
    }
  })
})

describe('resolveDeployServer', () => {
  it('production на s2 независимо от архивного списка и гейта', () => {
    for (const app of [...Object.keys(SERVER_APPS), ...E2E_GATED_APPS, 'pilot-app']) {
      expect(resolveDeployServer(app)).toBe('s2')
      expect(resolveDeployServer(app, 'production', [app])).toBe('s2')
      expect(resolveDeployServer(app, 'production', [])).toBe('s2')
    }
    expect(isBuiltOnS1('pilot-app', ['pilot-app'])).toBe(true)
  })

  it('staging недоступен даже для приложения из архивного списка', () => {
    expect(() => resolveDeployServer('pilot-app', 'staging', ['pilot-app'])).toThrow(/staging/i)
  })
  it('сборка на s1 не меняет сервер, где приложение ЗАПУСКАЕТСЯ (getServerForApp)', () => {
    for (const app of BUILD_ON_S1_APPS) {
      expect(getServerForApp(app)).toBe('s2')
    }
  })
})

describe('BUILD_ON_S1_APPS', () => {
  it('каждое приложение известно SERVER_APPS (не опечатка в имени)', () => {
    for (const app of BUILD_ON_S1_APPS) {
      expect(SERVER_APPS[app]).toBeDefined()
    }
  })

  it('не содержит приложений, которые перезапускают сами себя (release-фаза на s2 их отвергает)', () => {
    expect(BUILD_ON_S1_APPS).not.toContain('dashboard')
    expect(BUILD_ON_S1_APPS).not.toContain('dashboard-agent')
  })

  it('без дубликатов', () => {
    expect(new Set(BUILD_ON_S1_APPS).size).toBe(BUILD_ON_S1_APPS.length)
  })
})

describe('getAppPort', () => {
  it('возвращает известный порт из канона', () => {
    expect(getAppPort('dashboard')).toBe(3002)
    expect(getAppPort('dashboard-agent')).toBe(3100)
  })

  it('неизвестное приложение — undefined (нет безопасного дефолта для порта)', () => {
    expect(getAppPort('несуществующее-приложение')).toBeUndefined()
  })

  it('согласован с APP_PORTS', () => {
    for (const [app, port] of Object.entries(APP_PORTS)) {
      expect(getAppPort(app)).toBe(port)
    }
  })
})

describe('getCurrentServer', () => {
  it('без SERVER_NAME/подходящего hostname падает на s2', () => {
    const prev = process.env['SERVER_NAME']
    delete process.env['SERVER_NAME']
    try {
      expect(getCurrentServer()).toBe('s2')
    } finally {
      if (prev !== undefined) {
        process.env['SERVER_NAME'] = prev
      }
    }
  })
})
