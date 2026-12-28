const CACHE = 'nnnbook-__VERSION__'
const COVERS = 'nnnbook-covers'
const FILES = __FILES__

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== COVERS).map(k => caches.delete(k))))
  .then(() => self.clients.claim())))

const cacheFirst = async (name, req) => {
  const hit = await caches.match(req, { ignoreVary: true })
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok) (await caches.open(name)).put(req, res.clone())
  return res
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  if (url.pathname.startsWith('/api/covers/')) return e.respondWith(cacheFirst(COVERS, e.request))
  if (url.pathname.startsWith('/api/')) return
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match('/', { ignoreVary: true })))
  e.respondWith(cacheFirst(CACHE, e.request))
})
