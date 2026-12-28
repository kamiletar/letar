import { resolve4, resolve6 } from 'node:dns/promises'
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'

export async function addresses(name, ipv4 = resolve4, ipv6 = resolve6) {
  const records = await Promise.all([ipv4, ipv6].map(async (resolve) => {
    try {
      return await resolve(name)
    } catch (error) {
      if (['ENODATA', 'ENOTFOUND'].includes(error.code)) { return [] }
      throw error
    }
  }))
  return records.flat()
}

function domains(routers) {
  const result = new Set()
  for (const router of routers) {
    if (
      !router.tls || router.status !== 'enabled' || !router.entryPoints.includes('websecure')
      || !/@(file|docker)$/.test(router.name)
    ) { continue }
    // Только явные Host в начале правила или среди альтернатив, без HostRegexp и отрицаний.
    for (const part of router.rule.split('||')) {
      // В значении из Compose иногда остаётся CR перед закрывающей кавычкой.
      const match = /^\s*Host\(\s*([\x60"])([a-z0-9.-]+)\r?\1\s*\)\s*$/i.exec(part)
      if (!match) { continue }
      const domain = match[2].toLowerCase()
      if (domain.startsWith('www.') || domain.length + 4 > 253) { continue }
      const labels = domain.split('.')
      if (labels.length < 2 || !/^[a-z][a-z0-9-]{1,62}$/.test(labels.at(-1))) { continue }
      if (labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) {
        result.add(domain)
      }
    }
  }
  return [...result].sort()
}

export async function reconcile(routers, lookup, allowed, previous) {
  const http = { routers: {}, middlewares: {} }
  await Promise.all(
    domains(routers).map(async (domain) => {
      const name = 'www-' + domain
      const www = 'www.' + domain
      try {
        const records = await Promise.all([domain, www].map((host) => lookup(host)))
        if (!records.every((ips) => ips.length && ips.every((ip) => allowed.includes(ip)))) { return }
      } catch {
        console.warn('Ошибка DNS для', domain)
        if (!previous?.http.routers[name]) { return }
      }
      http.routers[name] = {
        entryPoints: ['websecure'],
        rule: 'Host(\x60' + www + '\x60)',
        priority: 10000,
        tls: { certResolver: 'http' },
        middlewares: [name],
        service: 'noop@internal',
      }
      http.middlewares[name] = {
        redirectRegex: {
          regex: '(?i)^https://[^/]+(/.*)$',
          replacement: 'https://' + domain + '$1',
          permanent: true,
        },
      }
    }),
  )
  return { http }
}

export async function listRouters(request = fetch) {
  const routers = []
  for (let page = 1;; page++) {
    const response = await request('http://127.0.0.1:9081/api/http/routers?per_page=100&page=' + page, {
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) { throw new Error('API Traefik: ' + response.status) }
    routers.push(...await response.json())
    // На последней странице Traefik возвращает номер первой.
    if (Number(response.headers.get('X-Next-Page')) <= page) { return routers }
  }
}

if (import.meta.main) {
  const allowed = process.argv.slice(2)
  if (!allowed.length) { throw new Error('Укажите публичные адреса сервера') }
  let config
  let payload = '{}'
  createServer((request, response) => {
    if (request.url !== '/www' || request.method !== 'GET') { return response.writeHead(404).end() }
    response.writeHead(200, { 'Content-Type': 'application/json' })
    response.end(payload)
  }).listen(9082, '127.0.0.1')

  for (;;) {
    try {
      const next = await reconcile(await listRouters(), addresses, allowed, config)
      const names = Object.keys(next.http.routers).sort().join(', ')
      if (!config || names !== Object.keys(config.http.routers).sort().join(', ')) {
        console.info('Маршруты www:', names || 'нет')
      }
      config = next
      // Traefik отвергает пустые вложенные секции, но принимает {} для снятия всех правил.
      payload = names ? JSON.stringify(next) : '{}'
      await sleep(300_000)
    } catch (error) {
      console.error('Не удалось обновить www:', error.message)
      await sleep(15_000)
    }
  }
}
