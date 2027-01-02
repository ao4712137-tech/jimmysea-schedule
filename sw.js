const CACHE = 'jsa-legacy-v4';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('jsa-legacy-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  /* 音频/视频 Range 请求与媒体文件直接放行：拦截/缓存 206 或几十 MB 视频会让 iOS 无声、播不了并拖死图片加载 */
  if (req.headers.has('range')) return;
  if (/\.(mp4|mp3|m4a|mov|webm|ogg|wav)(\?|$)/i.test(req.url)) return;
  const isPage = req.mode === 'navigate' || req.url.endsWith('.webmanifest');
  if (isPage) {
    e.respondWith(fetch(req).then(res => {
      if (res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./'))));
  } else {
    /* 静态资源缓存优先、命中不再重复联网，省手机带宽；刷新键会清缓存拿新版 */
    e.respondWith(caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      });
    }));
  }
});
