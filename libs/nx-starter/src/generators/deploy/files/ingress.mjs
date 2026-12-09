import { Resolver } from 'node:dns/promises'
import { runRelease } from './release.mjs'

const descriptions = {
  'missing-release': 'Сначала выпусти приложение.',
  'unstable-upstream': 'Выпусти приложение с постоянным loopback-портом.',
  'unhealthy-upstream': 'На VPS не отвечает HTTP-проверка приложения.',
  'port-conflict': 'Порты 80/443 или имя прокси уже заняты. Проверь существующий прокси.',
  'domain-conflict': 'Домен уже используется другим проектом на VPS.',
  'dns-mismatch': 'DNS должен указывать на выбранный IPv4 VPS. Проверь записи A и AAAA.',
  'missing-ip': 'Для управляемого публичного маршрута укажи публичный IPv4 VPS в профиле.',
  ready: 'Caddy готов к настройке маршрута.',
  configured: 'Маршрут Caddy настроен.',
  external: 'В существующем прокси направь домен на указанный upstream и включи TLS.',
}

export async function inspectRoute(manifest, profile, options) {
  const route = await runRelease(manifest, profile, options, 'route-plan')
  const { domain, proxy, publicIp, tls } = profile.access
  const result = { ...route, domain, proxy, verification: tls }
  if (proxy === 'managed' && tls === 'public' && ['ready', 'configured'].includes(route.state)) {
    if (!publicIp) { return { ...result, state: 'missing-ip' } }
    const resolver = new Resolver({ timeout: 2000, tries: 2 })
    const [addresses, ipv6] = await Promise.all([
      resolver.resolve4(domain).catch(() => []),
      resolver.resolve6(domain).catch((error) => error.code === 'ENODATA' ? [] : ['unknown']),
    ])
    if (addresses.length !== 1 || addresses[0] !== publicIp || ipv6.length !== 0) {
      return { ...result, state: 'dns-mismatch' }
    }
  }
  if (tls === 'public' && ['configured', 'external'].includes(route.state)) {
    const check = new URL(manifest.healthPath, 'https://' + domain)
    if (check.hostname !== domain) { throw new Error('Путь проверки должен относиться к настроенному домену.') }
    const response = await fetch(check, { redirect: 'error', signal: AbortSignal.timeout(6000) }).catch(() => undefined)
    result.tls = response?.ok ? 'verified' : 'unverified'
    await response?.body?.cancel()
  }
  return result
}

export function routeText(route) {
  return [
    descriptions[route.state],
    route.tls === 'verified' ? `Адрес: https://${route.domain}` : `Домен: ${route.domain}`,
    ...(route.upstream ? ['Upstream на VPS: ' + route.upstream] : []),
    ...(route.state === 'ready' ? ['ID плана маршрута: ' + route.id] : []),
    ...(route.tls === 'verified'
      ? [
        `HTTPS: ${
          route.verification === 'internal' ? 'проверен локально с CA Caddy' : 'проверен по публичному адресу'
        }`,
      ]
      : route.tls === 'unverified'
      ? ['HTTPS пока не подтверждён.']
      : []),
  ].join('\n')
}
