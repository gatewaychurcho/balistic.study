// Baltic Hustle — keeps the game in the browser once it has been opened online, so it plays offline after that.
// The page itself: the network's copy when there is one (a new version is picked up by itself), the kept copy when
// there's none or it's slow; the icons and the manifest from the kept copies.
const CACHE = 'baltic-hustle-v386-580';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png', './icons/icon-180.png', './icons/favicon-32.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('baltic-hustle-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    const kept = () => caches.match('./index.html').then(m => m || caches.match('./'));
    const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); } return res; });
    // (online but slow: after 4 s the kept copy, while the new one still lands in the cache for next time)
    e.respondWith(Promise.race([net, new Promise(ok => setTimeout(ok, 4000)).then(() => kept().then(m => m || net))]).catch(() => kept()));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
});
