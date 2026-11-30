const scope = new URL(self.registration.scope);
const cachePrefix = `agenda-pro:${scope.pathname}:`;
const cacheName = cachePrefix + new URL(self.location.href).search;
const offlinePage = new URL('offline.html', scope).href;
const assetPath = new URL('build/assets/', scope).pathname;

self.addEventListener('install', event => {
    event.waitUntil(caches.open(cacheName).then(cache => cache.add(new Request(offlinePage, { cache: 'reload' }))));
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName).map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener('message', event => {
    if (event.data === 'activate-update') {
        event.waitUntil(self.skipWaiting());
    }
});

self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== scope.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith(fetch(request).catch(async () => {
            const cache = await caches.open(cacheName);
            return (await cache.match(offlinePage)) || Response.error();
        }));
        return;
    }

    if (!url.pathname.startsWith(assetPath) || url.search) return;

    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok && !response.redirected && response.type === 'basic') {
            event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
        }
        return response;
    })());
});
