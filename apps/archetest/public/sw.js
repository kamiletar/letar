// Этот файл обновляет ранее зарегистрированный офлайн-режим экспресс-теста.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await caches.delete('express-pages')
    await self.registration.unregister()
  })())
})
