import { build, files, version } from '$service-worker'

const CACHE = `edt-${version}`
const STATIQUES = [...build, ...files]

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(cache => cache.addAll(STATIQUES)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(cle => cle !== CACHE).map(cle => caches.delete(cle))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const cle = e.request.mode === 'navigate' ? '/' : e.request
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    if (STATIQUES.includes(url.pathname)) return (await cache.match(url.pathname)) ?? fetch(e.request)
    try {
      const reponse = await fetch(e.request)
      if (reponse.ok && !reponse.redirected) cache.put(cle, reponse.clone())
      return reponse
    } catch {
      return (await cache.match(cle)) ?? Response.error()
    }
  })())
})
