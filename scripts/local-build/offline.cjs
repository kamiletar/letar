// Снимки общедоступных ресурсов доступны только компилятору, без токенов.
const responses = require('./responses.json')
const original = globalThis.fetch
globalThis.fetch = async (request, init) => {
  const url = typeof request === 'string' ? request : request.url ?? String(request)
  if (!Object.hasOwn(responses, url)) { return original(request, init) }
  return new Response(Buffer.from(responses[url], 'base64'), {
    headers: { 'content-type': url.endsWith('.ttf') ? 'font/ttf' : 'application/json' },
  })
}
