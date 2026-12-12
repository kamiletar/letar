/** После выхода забываем HTML личных страниц. Очередь черновиков остаётся в IndexedDB. */
export async function clearOfflinePages(): Promise<void> {
  try {
    const keys = await window.caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith('notebook-pages-')).map((key) => window.caches.delete(key)))
  } catch {
    // В браузерах без CacheStorage офлайн-копий нет.
  }
}
