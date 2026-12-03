import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { readdirSync, readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import sharp from 'sharp'

const port = '35917'
const base = `http://127.0.0.1:${port}`
const ticksPerSecond = Number(execFileSync('getconf', ['CLK_TCK'], { encoding: 'utf8' }))
const env = { ...process.env, PATH: '/usr/local/bin:/usr/bin:/bin', HOSTNAME: '127.0.0.1', PORT: port }
const switchyard = process.argv.includes('--switchyard')

function processes(root) {
  const rows = new Map()
  for (const pid of readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
      const fields = stat.slice(stat.lastIndexOf(')') + 2).trim().split(/\s+/)
      const status = readFileSync(`/proc/${pid}/status`, 'utf8')
      rows.set(Number(pid), {
        parent: Number(fields[1]),
        ticks: Number(fields[11]) + Number(fields[12]),
        rss: Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0),
      })
    } catch (error) {
      // Процесс может завершиться между чтениями procfs.
      if (error.code !== 'ENOENT' && error.code !== 'ESRCH') { throw error }
    }
  }
  const visit = (pid) => [rows.get(pid), ...Array.from(rows, ([id, row]) => row.parent === pid ? visit(id) : []).flat()]
  return visit(root).filter(Boolean).reduce((total, row) => ({
    ticks: total.ticks + row.ticks,
    rss: total.rss + row.rss,
    processes: total.processes + 1,
  }), { ticks: 0, rss: 0, processes: 0 })
}

function percentile(samples, ratio) {
  const sorted = [...samples].sort((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * ratio) - 1]
}

async function request(variant, file, width, height) {
  const query = new URLSearchParams({ url: `/api/images/${file}`, w: width, h: height })
  const start = performance.now()
  const response = await fetch(`${base}/api/og-${variant}?${query}`, { signal: AbortSignal.timeout(15000) })
  const bytes = Buffer.from(await response.arrayBuffer())
  const latency = performance.now() - start
  const kernel = Number(response.headers.get('server-timing')?.match(/^image;dur=([\d.]+)$/)?.[1])
  if (!response.ok || response.headers.get('content-type') !== 'image/jpeg' || !Number.isFinite(kernel)) {
    throw new Error(`${variant}/${file}: ${response.status} ${bytes.toString().slice(0, 150)}`)
  }
  return { bytes, latency, kernel }
}

async function run(variant, file, width, height, concurrency, count) {
  const child = switchyard
    ? spawn('node', [
      'node_modules/next/dist/bin/next',
      'start',
      '--experimental-new-server',
      '-H',
      '127.0.0.1',
      '-p',
      port,
    ], { env })
    : spawn('node', ['server.js'], { cwd: '.next/standalone', env })
  const closed = once(child, 'close')
  let log = ''
  child.stdout.on('data', (data) => {
    log += data
  })
  child.stderr.on('data', (data) => {
    log += data
  })
  try {
    for (let attempt = 0;; attempt++) {
      try {
        const probe = await fetch(`${base}/proxy-smoke`, { signal: AbortSignal.timeout(500) })
        if (probe.ok && (await probe.json()).ok) { break }
      } catch {
        if (child.exitCode !== null || attempt >= 60) { throw new Error(log) }
      }
      if (attempt >= 60) { throw new Error(log) }
      await delay(100)
    }

    if (variant === 'go') {
      const protectedUrl = `${base}/api/og-go?protected=1&url=/api/images/small.jpg&w=400&h=210`
      const rejected = await fetch(protectedUrl)
      const allowed = await fetch(protectedUrl, { headers: { cookie: 'benchmark=allowed' } })
      if (rejected.status !== 401 || allowed.status !== 200) {
        throw new Error(`Proxy smoke: ${rejected.status}, ${allowed.status}`)
      }
      await Promise.all([rejected.arrayBuffer(), allowed.arrayBuffer()])
    }

    const example = await request(variant, file, width, height)
    const metadata = await sharp(example.bytes).metadata()
    if (metadata.width !== width || metadata.height !== height) { throw new Error('Неверные размеры JPEG') }
    for (let i = 0; i < 6; i++) { await request(variant, file, width, height) }

    const before = processes(child.pid)
    let peak = before.rss
    const sampler = setInterval(() => {
      peak = Math.max(peak, processes(child.pid).rss)
    }, 100)
    const results = []
    let next = 0
    const started = performance.now()
    try {
      await Promise.all(Array.from({ length: concurrency }, async () => {
        while (next++ < count) {
          const { latency, kernel } = await request(variant, file, width, height)
          results.push({ latency, kernel })
        }
      }))
    } finally {
      clearInterval(sampler)
    }
    const seconds = (performance.now() - started) / 1000
    const after = processes(child.pid)
    const cpuMs = (after.ticks - before.ticks) * 1000 / ticksPerSecond
    const latencies = results.map((item) => item.latency)
    console.log(JSON.stringify({
      mode: switchyard ? 'switchyard' : 'standalone',
      variant,
      file,
      width,
      height,
      concurrency,
      count,
      requestsPerSecond: count / seconds,
      p50Ms: percentile(latencies, 0.50),
      p95Ms: percentile(latencies, 0.95),
      p99Ms: percentile(latencies, 0.99),
      imageP50Ms: percentile(results.map((item) => item.kernel), 0.50),
      cpuMsPerRequest: cpuMs / count,
      cpuPercent: cpuMs / (seconds * 10),
      peakRssMiB: Math.max(peak, after.rss) / 1024,
      processes: after.processes,
      jpegBytes: example.bytes.length,
    }))
  } finally {
    child.kill()
    await closed
  }
}

if (switchyard) {
  await run('go', 'large.jpg', 1200, 630, 4, 100)
} else {
  for (const file of ['small.jpg', 'large.jpg', 'large.png']) {
    await run('node', file, 1200, 630, 1, 25)
  }
  for (const order of [['node', 'go'], ['go', 'node'], ['node', 'go']]) {
    for (const variant of order) { await run(variant, 'large.jpg', 1200, 630, 4, 100) }
  }
}
