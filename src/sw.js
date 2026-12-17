// Service worker: keeps a copy of the whole app so the cards work offline.
//
// Not bundled: the offline plugin in vite.config.js copies it to dist/sw.js at build time and
// fills in VERSION and FILES (every file in dist). A new VERSION makes the browser install this
// worker again, which downloads every file into a new cache and deletes the old one.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = `chess-cards-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // 'reload' skips the HTTP cache, so a new version never stores files left over from the old one.
      .then((cache) => cache.addAll(['./', ...FILES].map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chess-cards-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first: the saved copy is used even when online. Files only change with a new VERSION.
// ignoreVary: some servers send "Vary: Origin", and the page's module script asks with an Origin
// header that the install requests did not have, which would otherwise miss the cache.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true, ignoreVary: true }))
      .then((hit) => hit || fetch(event.request))
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'version' && event.ports[0]) event.ports[0].postMessage(VERSION);
});
