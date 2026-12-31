import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, request } from 'node:https'
import { join } from 'node:path'
import test from 'node:test'
import { WebSocket, WebSocketServer } from 'ws'

import { canPromote, createSelector } from './contract.mjs'
import pilot from './pilot.json' with { type: 'json' }

test('Переходы требуют устойчивого сигнала, при смене поколения запись не повторяется', () => {
  const edge = createSelector(pilot)
  const read = { authorized: true, method: 'GET' }
  assert.equal(edge.route(read).status, 503)
  const probe = (live, snapshot = true) => edge.observe({ live, snapshot })
  for (let i = 0; i < 6; i++) { probe(true) }
  const live = edge.route(read)
  assert.equal(live.mode, 'Live')
  probe(false)
  probe(true)
  assert.equal(edge.route(read).epoch, live.epoch)
  probe(false)
  probe(false)
  probe(false)
  assert.equal(edge.route(read).mode, 'Snapshot')
  assert.equal(edge.route({ ...read, method: 'POST', epoch: live.epoch }).status, 409)
  assert.equal(edge.route({ ...read, upgrade: true }).status, 409)
  for (let i = 0; i < 5; i++) { probe(true) }
  assert.equal(edge.route(read).mode, 'Snapshot')
  probe(true)
  assert.equal(edge.route(read).mode, 'Live')
  for (let i = 0; i < 3; i++) { probe(false, false) }
  assert.equal(edge.route(read).status, 503)
  assert.equal(edge.route({ authorized: false }).status, 403)
})

test('Продвижение требует действующей приёмки того же кандидата и решения владельца', () => {
  const accepted = {
    app: 'demo',
    sha: 'a'.repeat(40),
    digest: 'sha256:' + 'b'.repeat(64),
    gatesPassed: true,
    schemaCompatible: true,
    healthy: true,
  }
  const promotion = {
    app: accepted.app,
    sha: accepted.sha,
    digest: accepted.digest,
    approved: true,
    target: 'prod',
  }
  assert.equal(canPromote(accepted, promotion), true)
  for (
    const change of [
      { approved: false },
      { digest: 'latest' },
      { digest: 'sha256:' + 'c'.repeat(64) },
      { sha: 'd'.repeat(40) },
      { app: 'other' },
      { target: 'alpha' },
    ]
  ) {
    assert.equal(canPromote(accepted, { ...promotion, ...change }), false)
  }
  for (const flag of ['gatesPassed', 'schemaCompatible', 'healthy']) {
    assert.equal(canPromote({ ...accepted, [flag]: false }, promotion), false)
  }
})

test('Один HTTPS origin на loopback, гостевой запрет, Live → Snapshot → Live', { timeout: 10000 }, async (t) => {
  mkdirSync(join(process.cwd(), '.claude/artifacts'), { recursive: true })
  const dir = mkdtempSync(join(process.cwd(), '.claude/artifacts/alpha-tls-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const key = join(dir, 'server.key')
  const cert = join(dir, 'server.pem')
  execFileSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-days',
    '1',
    '-keyout',
    key,
    '-out',
    cert,
    '-subj',
    '/CN=' + pilot.host,
    '-addext',
    'subjectAltName=DNS:' + pilot.host,
  ], { stdio: 'ignore' })
  const ca = readFileSync(cert)
  const ticket = randomBytes(32).toString('hex')
  const hmr = new WebSocketServer({ noServer: true })
  const edge = createSelector(pilot, () => {
    for (const client of hmr.clients) { client.close(1012) }
  })
  const server = createServer({ key: readFileSync(key), cert: ca }, (req, res) => {
    const authorized = req.headers.host === pilot.host && req.headers.authorization === ticket
    const choice = edge.route({ authorized, method: req.method })
    res.writeHead(choice.status, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' })
    res.end(choice.mode ?? '')
  })
  const origin = 'https://' + pilot.host
  server.on('upgrade', (req, socket, head) => {
    const authorized = req.headers.host === pilot.host && req.headers.authorization === ticket
      && req.headers.origin === origin && req.url === '/_next/webpack-hmr'
    const { status } = edge.route({ method: 'GET', authorized, upgrade: true })
    if (status !== 200) {
      socket.end('HTTP/1.1 ' + status + ' Rejected\r\nConnection: close\r\n\r\n')
      return
    }
    hmr.handleUpgrade(req, socket, head, (ws) => {
      ws.on('message', () => ws.send('fixture-update'))
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  function visit(authorization, host = pilot.host) {
    return new Promise((resolve, reject) => {
      const req = request({
        hostname: '127.0.0.1',
        port: server.address().port,
        servername: pilot.host,
        ca,
        headers: { host, authorization },
        agent: false,
      }, async (res) => {
        let body = ''
        for await (const chunk of res) { body += chunk }
        resolve([res.statusCode, body, res.headers['x-robots-tag']])
      })
      req.on('error', reject)
      req.end()
    })
  }
  async function connect(sender) {
    const client = new WebSocket('wss://' + pilot.host + ':' + server.address().port + '/_next/webpack-hmr', {
      ca,
      origin: sender,
      headers: { host: pilot.host, authorization: ticket },
      lookup: (_name, _options, done) => done(null, '127.0.0.1', 4),
      family: 4,
      handshakeTimeout: 3000,
    })
    t.after(() => client.terminate())
    await once(client, 'open')
    const update = once(client, 'message')
    client.send('change')
    assert.equal(String((await update)[0]), 'fixture-update')
    return client
  }
  let socket
  assert.deepEqual(await visit(''), [403, '', 'noindex'])
  assert.deepEqual(await visit(ticket, 'other.test'), [403, '', 'noindex'])
  for (const [live, count, expected] of [[true, 6, 'Live'], [false, 3, 'Snapshot'], [true, 6, 'Live']]) {
    const closed = socket && expected === 'Snapshot' ? once(socket, 'close') : undefined
    for (let i = 0; i < count; i++) { edge.observe({ live, snapshot: true }) }
    assert.deepEqual(await visit(ticket), [200, expected, 'noindex'])
    if (expected === 'Live') {
      await assert.rejects(connect('https://other.test'), /403/)
      socket = await connect(origin)
    } else {
      assert.equal((await closed)[0], 1012)
      await assert.rejects(connect(origin), /409/)
    }
  }
})
