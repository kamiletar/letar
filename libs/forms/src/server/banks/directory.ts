import { validateBankAccountWithBik } from '@letar/forms-core/validators/ru'

const hour = 3600000
const maxZip = 2 * 1024 * 1024
const invalid = () => new Error('Некорректный справочник БИК')

// Архив ЦБ содержит один XML с DEFLATE и дескриптором после данных.
// Размеры берём из центрального каталога. Файлы на диск не извлекаем.
function crc32(bytes: Uint8Array) {
  let crc = -1
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) { crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0) }
  }
  return ~crc >>> 0
}

async function bounded(stream: ReadableStream<Uint8Array>, limit: number) {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) { break }
    size += value.length
    if (size > limit) {
      await reader.cancel()
      throw invalid()
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return bytes
}

export async function unpack(zip: Uint8Array<ArrayBuffer>) {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)
  const u32 = (i: number) => view.getUint32(i, true)
  const u16 = (i: number) => view.getUint16(i, true)
  const end = zip.length - 22
  if (
    end < 30 || u32(0) !== 0x04034b50 || u16(8) !== 8
    || u32(end) !== 0x06054b50 || u16(end + 10) !== 1
  ) { throw invalid() }
  const central = u32(end + 16)
  const start = 30 + u16(26) + u16(28)
  if (central + 46 > end || u32(central) !== 0x02014b50 || start + u32(central + 20) > central) { throw invalid() }
  const stream = new Blob([zip.subarray(start, start + u32(central + 20))]).stream().pipeThrough(
    new DecompressionStream('deflate-raw'),
  )
  const bytes = await bounded(stream, 8 * 1024 * 1024)
  if (bytes.length !== u32(central + 24) || crc32(bytes) !== u32(central + 16)) { throw invalid() }
  return new TextDecoder('windows-1251', { fatal: true }).decode(bytes)
}

const entities: Record<string, string> = { quot: '"', apos: "'", amp: '&', lt: '<', gt: '>' }
function attributes(tag: string) {
  return Object.fromEntries(
    Array.from(
      tag.matchAll(/\s(\w+)="([^"]*)"/g),
      ([, key, value]) => [
        key,
        value.replace(/&(quot|apos|amp|lt|gt);/g, (_, name: string) => entities[name]),
      ],
    ),
  )
}

// Читаем только фиксированные элементы и атрибуты полного ED807.
export function parseDirectory(xml: string) {
  const date = xml.match(/<ED807\b[^>]*\bBusinessDay="(\d{4}-\d{2}-\d{2})"/)?.[1]
  if (!date || !xml.trimEnd().endsWith('</ED807>') || xml.includes('<!')) { throw invalid() }
  const banks: { bik: string; bankName: string; branch?: string; corrAccount: string }[] = []
  for (const block of xml.split('<BICDirectoryEntry ').slice(1)) {
    const bik = attributes(' ' + block.split('>', 1)[0]).BIC
    const info = attributes(block.match(/<ParticipantInfo\b[^>]*>/)?.[0] ?? '')
    // Только кредитные организации и филиалы. У ликвидаторов тоже встречаются активные корсчета.
    if (info.PtType !== '20' && info.PtType !== '30') { continue }
    if (!/^04\d{7}$/.test(bik) || info.ParticipantStatus !== 'PSAC' || !info.NameP) { continue }
    for (const [tag] of block.matchAll(/<Accounts\b[^>]*>/g)) {
      const { Account: corrAccount, AccountStatus, RegulationAccountType } = attributes(tag)
      if (
        AccountStatus === 'ACAC' && RegulationAccountType === 'CRSA' && /^301\d{17}$/.test(corrAccount)
        && validateBankAccountWithBik(corrAccount, bik, true)
      ) {
        banks.push({ bik, bankName: info.NameP, branch: info.Nnp, corrAccount })
      }
    }
  }
  if (!banks.length) { throw invalid() }
  return { date, banks }
}

export async function download() {
  const response = await fetch('https://www.cbr.ru/s/newbik', { cache: 'no-store', signal: AbortSignal.timeout(10000) })
  if (!response.ok || !response.body) { throw invalid() }
  const result = parseDirectory(await unpack(await bounded(response.body, maxZip)))
  if (result.banks.length < 100) { throw invalid() }
  return result
}

export function createLoader(read: typeof download, now = Date.now) {
  let cached: Awaited<ReturnType<typeof download>> | undefined
  let fetched = 0
  let retry = 0
  let pending: ReturnType<typeof download> | undefined
  return async () => {
    if (cached && now() - fetched < hour) { return { ...cached, stale: false } }
    if (now() >= retry) {
      try {
        pending ??= read()
        cached = await pending
        fetched = now()
        return { ...cached, stale: false }
      } catch {
        retry = now() + 60000
      } finally {
        pending = undefined
      }
    }
    if (cached && now() - fetched < 24 * hour) { return { ...cached, stale: true } }
    throw new Error('Справочник БИК временно недоступен')
  }
}
