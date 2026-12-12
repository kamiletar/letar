const POLL_MS = 2500
const MAX_DURATION_MS = 10 * 60 * 1000

export function verificationStream(
  readStatus: () => Promise<'pending' | 'verified' | 'closed'>,
  signal?: AbortSignal,
): Response {
  const encoder = new TextEncoder()
  const deadline = Date.now() + MAX_DURATION_MS
  let timer: ReturnType<typeof setTimeout> | undefined
  let closed = false

  function stop() {
    closed = true
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      signal?.addEventListener('abort', stop, { once: true })
      controller.enqueue(encoder.encode(': connected\n\n'))

      async function poll() {
        if (closed || signal?.aborted) {
          return
        }
        const status = Date.now() < deadline ? await readStatus().catch(() => 'closed' as const) : 'closed'
        if (closed) {
          return
        }
        if (status === 'pending') {
          controller.enqueue(encoder.encode(': heartbeat\n\n'))
          timer = setTimeout(() => void poll(), POLL_MS)
          return
        }
        const event = status === 'verified' ? 'data: {"verified":true}\n\n' : 'event: timeout\ndata: {}\n\n'
        controller.enqueue(encoder.encode(event))
        stop()
        controller.close()
      }

      void poll()
    },
    cancel: stop,
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
