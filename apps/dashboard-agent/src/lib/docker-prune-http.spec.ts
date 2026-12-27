import Docker from 'dockerode'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, it, vi } from 'vitest'
import { runDockerPrune } from './docker-prune'

let client: Docker

vi.mock('./docker', () => ({
  get docker() {
    return client
  },
}))

it('передаёт полный фильтр until через реальный HTTP-транспорт dockerode', async () => {
  const requests: string[] = []
  const server = createServer((request, response) => {
    const target = request.url ?? ''
    requests.push(target)
    request.resume()
    response.setHeader('content-type', 'application/json')
    if (request.method === 'POST' && target === '/images/prune') {
      response.end('{"ImagesDeleted":[],"SpaceReclaimed":0}')
      return
    }

    const url = new URL(target, 'http://127.0.0.1')
    const filter = url.searchParams.get('filters')
    if (request.method !== 'POST' || url.pathname !== '/build/prune' || filter !== '{"until":["168h"]}') {
      response.statusCode = 400
      response.end('{"message":"Некорректный фильтр очистки сборочного кеша"}')
      return
    }

    response.end('{"SpaceReclaimed":500}')
  })

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const { port } = server.address() as AddressInfo
    client = new Docker({ host: '127.0.0.1', port, protocol: 'http' })

    await expect(runDockerPrune()).resolves.toMatchObject({ builderReclaimedBytes: 500 })
    expect(requests).toHaveLength(2)
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})
