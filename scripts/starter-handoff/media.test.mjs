import { expect, test } from 'bun:test'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeMediaBundle, restoreMedia } from './media.mjs'

async function fixture(operation) {
  const root = await mkdtemp(join(tmpdir(), 'letar-handoff-media-'))
  const source = join(root, 'source')
  await mkdir(join(source, 'public'), { recursive: true })
  await mkdir(join(source, 'private'))
  await mkdir(join(source, 'empty'))
  await writeFile(join(source, 'public', 'photo.txt'), 'public media')
  await writeFile(join(source, 'private', 'document.txt'), 'private media')
  try {
    await operation(root, source)
  } finally {
    await rm(root, { force: true, recursive: true })
  }
}

function sign(body, key) {
  return createHmac('sha256', key).update(body).digest('hex')
}

async function site(path, key, credential) {
  const received = []
  const server = createServer(async (request, response) => {
    if (request.method === 'POST' && request.url === '/webhook/fixture') {
      let body = ''
      for await (const chunk of request) { body += chunk }
      if (request.headers['x-fixture-signature'] === sign(body, key)) {
        received.push(body)
        response.statusCode = 204
      } else {
        response.statusCode = 401
      }
      response.end()
      return
    }
    if (request.url === '/public') {
      response.end(await readFile(join(path, 'public', 'photo.txt')))
      return
    }
    if (request.url === '/private' && request.headers.authorization === 'Bearer ' + credential) {
      response.end(await readFile(join(path, 'private', 'document.txt')))
      return
    }
    response.statusCode = 404
    response.end()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    received,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

test('переносит медиадерево, сохраняет ограничения доступа и проверяет новый callback', async () => {
  await fixture(async (root, source) => {
    const bundle = join(root, 'bundle')
    const target = join(root, 'target')
    const report = await makeMediaBundle({ source, output: bundle })
    expect(report).toMatchObject({ status: 'snapshot-ready', files: 2, bytes: 25 })
    expect(await restoreMedia({ bundle, output: target, expectedSha256: report.manifestSha256 }))
      .toEqual({ status: 'restored', files: 2, bytes: 25 })
    expect(await readdir(join(target, 'empty'))).toEqual([])

    const previousKey = randomUUID()
    const nextKey = randomUUID()
    const owner = randomUUID()
    const previous = await site(source, previousKey, owner)
    const next = await site(target, nextKey, owner)
    try {
      for (const app of [previous, next]) {
        expect(await (await fetch(app.origin + '/public')).text()).toBe('public media')
        expect((await fetch(app.origin + '/private')).status).toBe(404)
        expect(await (await fetch(app.origin + '/private', { headers: { authorization: 'Bearer ' + owner } })).text())
          .toBe('private media')
      }
      const event = JSON.stringify({ id: randomUUID(), event: 'fixture.delivery' })
      const send = (targetOrigin, key) =>
        fetch(targetOrigin + '/webhook/fixture', {
          method: 'POST',
          body: event,
          headers: { 'x-fixture-signature': sign(event, key) },
        })
      expect((await send(next.origin, previousKey)).status).toBe(401)
      expect((await send(next.origin, nextKey)).status).toBe(204)
      expect(next.received).toEqual([event])
      expect(previous.received).toEqual([])
    } finally {
      await Promise.all([previous.close(), next.close()])
    }
  })
})

test('оставляет существующее назначение нетронутым и не публикует повреждённый пакет', async () => {
  await fixture(async (root, source) => {
    const bundle = join(root, 'bundle')
    const target = join(root, 'target')
    const report = await makeMediaBundle({ source, output: bundle })
    await expect(restoreMedia({ bundle, output: target, expectedSha256: '0'.repeat(64) })).rejects.toThrow('SHA-256')
    await expect(restoreMedia({ bundle, output: source, expectedSha256: report.manifestSha256 })).rejects
      .toThrow('уже существует')
    await writeFile(join(bundle, 'files', 'private', 'document.txt'), 'broken media!')
    await expect(restoreMedia({ bundle, output: target, expectedSha256: report.manifestSha256 })).rejects
      .toThrow('контрольные суммы')
    expect((await readdir(root)).sort()).toEqual(['bundle', 'source'])
    expect(await readFile(join(source, 'private', 'document.txt'), 'utf8')).toBe('private media')
  })
})

test('отбрасывает ссылки и вложенное назначение', async () => {
  await fixture(async (root, source) => {
    await expect(makeMediaBundle({ source, output: join(source, 'nested') })).rejects.toThrow('вне источника')
    const external = join(root, 'external')
    await mkdir(external)
    await symlink(external, join(source, 'linked'), process.platform === 'win32' ? 'junction' : 'dir')
    await expect(makeMediaBundle({ source, output: join(root, 'bundle') })).rejects.toThrow('символическую ссылку')
    expect((await readdir(root)).sort()).toEqual(['external', 'source'])
  })
})
