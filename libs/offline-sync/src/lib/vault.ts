type RecordData = { salt: Uint8Array<ArrayBuffer>; iv: Uint8Array<ArrayBuffer>; bytes: ArrayBuffer; version: string }
/** Один зашифрованный снимок с очередью. Пароль остаётся в памяти вкладки. */
export async function openVault<T>(name: string, password: string) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('state')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  function access(next?: RecordData, expected?: string) {
    return new Promise<RecordData | undefined>((resolve, reject) => {
      const tx = db.transaction('state', next ? 'readwrite' : 'readonly')
      const store = tx.objectStore('state')
      const read = store.get('current')
      read.onsuccess = () => {
        if (!next) { return }
        if (read.result?.version !== expected) {
          tx.abort()
          return
        }
        store.put(next, 'current')
      }
      tx.oncomplete = () => resolve(read.result)
      tx.onabort = () => reject(tx.error ?? Error('Данные изменились в другой вкладке'))
    })
  }
  const initial = await access()
  const salt = initial?.salt ?? crypto.getRandomValues(new Uint8Array(16))
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', iterations: 600000, salt, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  async function read() {
    const row = await access()
    if (!row) { return }
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.iv }, key, row.bytes)
    return { value: JSON.parse(new TextDecoder().decode(plain)) as T, version: row.version }
  }
  async function write(value: T, expected?: string) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const bytes = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(value)),
    )
    await access({ salt, iv, bytes, version: crypto.randomUUID() }, expected)
  }
  return { read, write, close: () => db.close() }
}
