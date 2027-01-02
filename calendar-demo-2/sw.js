const CACHE = 'jsa-demo2-v3';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jsa-demo2-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  /* 127: 跨源 GET / 媒体 / Range 请求直接放行不拦截（Apps Script 实时源、音视频） */
  if (req.headers.has('range')) return;
  if (/\.(mp4|mp3|m4a|mov|webm|ogg|wav)(\?|$)/i.test(req.url)) return;
  if (new URL(req.url).origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || req.url.endsWith('.webmanifest');
  if (isPage) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.open(CACHE).then(c => c.match(req)).then(r => r || caches.open(CACHE).then(c => c.match('./')))));
  } else {
    e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(cached => {
      const network = fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => cached);
      return cached || network;
    }));
  }
});
