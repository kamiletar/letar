import { afterEach, describe, expect, it, vi } from 'vitest'
import { executeJob } from './cron-execution'
import { updateLog } from './cron-logs'
import type { CronJob } from './cron-types'
import { postDashboardAlert } from './dashboard-alert'

vi.mock('./app-registry', () => ({ getAppUrl: () => 'http://localhost/api/cron/example' }))
vi.mock('./app-secrets', () => ({ getAppCronSecret: () => 'test' }))
vi.mock('./cron-logs', () => ({ addLog: vi.fn(), generateLogId: () => 'log-1', updateLog: vi.fn() }))
vi.mock('./dashboard-alert', () => ({ postDashboardAlert: vi.fn() }))

const job: CronJob = {
  id: 'docker-prune',
  name: 'Docker Prune',
  app: 'dashboard-agent',
  endpoint: '/api/cron/docker-prune',
  schedule: '0 4 * * *',
  description: '',
  enabled: true,
}

afterEach(() => vi.unstubAllGlobals())

describe('executeJob', () => {
  it('записывает прикладную ошибку cron-роута с HTTP 200 и отправляет уведомление', async () => {
    const body = { success: false, error: 'Docker HTTP 400' }
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(body)))

    const result = await executeJob(job)

    expect(result).toMatchObject({ status: 'error', statusCode: 200, error: body.error })
    expect(updateLog).toHaveBeenCalledWith(
      'log-1',
      job.id,
      expect.objectContaining({
        status: 'error',
        responseBody: JSON.stringify(body),
      }),
    )
    expect(postDashboardAlert).toHaveBeenCalledWith(expect.objectContaining({
      type: 'CRON_FAILED',
      message: body.error,
    }))
  })

  it.each([
    ['успешный JSON', 'dashboard-agent', '{"success":true}'],
    ['текстовый ответ', 'dashboard-agent', 'ready'],
    ['ответ другого приложения', 'other-app', '{"success":false,"error":"частичный результат"}'],
  ])('сохраняет HTTP-статус успеха для случая «%s»', async (_name, app, body) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(body)))

    const result = await executeJob({ ...job, app })

    expect(result).toMatchObject({ status: 'success', statusCode: 200, error: null })
    expect(postDashboardAlert).not.toHaveBeenCalled()
  })

  it('сохраняет HTTP-ошибку при неуспешном статусе', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response('unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
        })
      ),
    )

    expect(await executeJob(job)).toMatchObject({
      status: 'error',
      statusCode: 503,
      error: 'HTTP 503: Service Unavailable',
    })
  })
})
