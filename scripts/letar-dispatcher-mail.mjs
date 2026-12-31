import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { request } from 'node:http'
import { Readable } from 'node:stream'

const identity = { project_key: 'c-web-letar', agent_name: 'repo-dev' }
const endpoint = 'http://127.0.0.1:8765/mcp/'
function check(ok) {
  if (!ok) { throw new Error('mail unavailable') }
}

function timestamp(value) {
  check(typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value))
  return new Date(value).toISOString()
}

function id(value) {
  check(Number.isSafeInteger(value) && value > 0)
  return value
}

function scope(project) {
  check(typeof project === 'string' && project.replaceAll('\\', '/').toLowerCase() === 'c:/web/letar')
}

export async function readMail(client) {
  async function call(name, params) {
    const result = await client.callTool({ name, arguments: { ...identity, ...params } })
    check(!result.isError)
    return result.structuredContent ?? JSON.parse(result.content[0].text)
  }
  const profile = await call('whois', { include_recent_commits: false })
  check(profile.name === identity.agent_name)
  const leases = await call('check_file_reservation_conflicts', { paths: ['**'] })
  scope(leases.project)
  check(leases.read_only === true && leases.output_truncated === false && Array.isArray(leases.own_active))
  // Ресурс inbox не помечает сообщения прочитанными. Тема, автор и текст не выводятся.
  const response = await client.readResource({
    uri: 'resource://inbox/repo-dev?project=c-web-letar&limit=10&include_bodies=false',
  })
  const inbox = JSON.parse(response.contents[0].text)
  scope(inbox.project)
  check(inbox.agent === identity.agent_name && Array.isArray(inbox.messages) && inbox.messages.length <= 10)
  return {
    project: identity.project_key,
    agent: identity.agent_name,
    lastActivity: timestamp(profile.last_active_ts),
    activeReservations: leases.own_active.length,
    reservations: leases.own_active.slice(0, 10).map((row) => ({
      id: id(row.id),
      exclusive: row.exclusive === true,
      expires: timestamp(row.expires_ts),
    })),
    inbox: inbox.messages.map((row) => ({
      id: id(row.id),
      created: timestamp(row.created_ts),
      important: ['high', 'urgent'].includes(row.importance),
      ackRequested: row.ack_required === true,
    })),
  }
}

// Только прямое соединение с loopback. Не наследуем системный прокси и не следуем редиректам.
function directPost(init, signal) {
  return new Promise((resolve, reject) => {
    const req = request(endpoint, {
      method: 'POST',
      agent: false,
      signal,
      headers: Object.fromEntries(new Headers(init.headers)),
    }, (res) => {
      if (![200, 202, 204].includes(res.statusCode)) {
        res.destroy()
        reject(new Error('mail unavailable'))
        return
      }
      if (res.statusCode !== 200) {
        res.resume()
        resolve(new Response(null, { status: res.statusCode }))
        return
      }
      let bytes = 0
      const body = Readable.toWeb(res).pipeThrough(
        new TransformStream({
          transform(chunk, controller) {
            bytes += chunk.byteLength
            check(bytes <= 256 * 1024)
            controller.enqueue(chunk)
          },
        }),
      )
      resolve(new Response(body, { headers: res.headers }))
    })
    req.on('error', reject)
    req.end(init.body)
  })
}

export async function mailSnapshot() {
  const signal = AbortSignal.timeout(8000)
  const client = new Client({ name: 'letar-dispatcher', version: '0.1' })
  const transport = new StreamableHTTPClientTransport(new URL(endpoint), {
    fetch: async (url, init) => {
      check(String(url) === endpoint)
      // Уведомления сервера для одноразового запроса не нужны.
      if (init?.method === 'GET') { return new Response(null, { status: 405 }) }
      check(init?.method === 'POST')
      return directPost(init, signal)
    },
  })
  try {
    return await Promise.race([
      (async () => {
        await client.connect(transport)
        return readMail(client)
      })(),
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('timeout')), { once: true })),
    ])
  } finally {
    await client.close()
  }
}
