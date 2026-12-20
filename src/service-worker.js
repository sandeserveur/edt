import { immutable, assets } from '$app/manifest'
import { version } from '$app/env'
import { asset } from '$app/paths'

const CACHE = `edt-${version}`
const STATIQUES = [...immutable, ...assets].map(f => asset(f.path))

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

async function viderDonnees() {
  const cache = await caches.open(CACHE)
  const requetes = await cache.keys()
  await Promise.all(requetes.filter(r => !STATIQUES.includes(new URL(r.url).pathname)).map(r => cache.delete(r)))
}

self.addEventListener('message', e => {
  if (e.data === 'deconnexion') e.waitUntil(viderDonnees())
})

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (url.origin === location.origin && url.pathname === '/api/logout') {
    e.respondWith(fetch(e.request).finally(viderDonnees))
    return
  }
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
