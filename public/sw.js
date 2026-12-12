const CACHE_NAME = 'callsheet-manager-v4';

const STATIC_ASSETS = [
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#107C41">
  <title>CallSheet Manager — Offline</title>
  <style>
    body{font:16px system-ui,sans-serif;max-width:34rem;margin:12vh auto;padding:0 1.25rem;color:#17212b}
    button{background:#107C41;color:white;border:0;border-radius:8px;padding:.75rem 1rem;font:inherit;cursor:pointer}
  </style>
</head>
<body>
  <h1>You’re offline</h1>
  <p>CallSheet Manager could not connect. Check your internet connection and try again.</p>
  <button onclick="location.reload()">Retry</button>
</body>
</html>`;

function isSafeToCache(response) {
  return Boolean(
    response &&
    response.ok &&
    !response.redirected &&
    response.type !== 'opaqueredirect'
  );
}

function isBypassPath(url) {
  const path = url.pathname;
  return (
    path.startsWith('/@') ||
    path.startsWith('/src/') ||
    path.startsWith('/node_modules/') ||
    path.startsWith('/__') ||
    path.startsWith('/_aistudio') ||
    path.endsWith('.ts') ||
    path.endsWith('.tsx') ||
    path.endsWith('.jsx') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t')
  );
}

async function cacheResponse(cache, key, response) {
  if (!isSafeToCache(response)) return;
  await cache.put(key, response.clone());
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Cache the canonical root document only. Never cache /index.html,
    // which may be redirected by the Pages edge.
    try {
      const home = await fetch(new Request('/', { cache: 'reload' }));
      if (isSafeToCache(home) && (home.headers.get('content-type') || '').includes('text/html')) {
        await cacheResponse(cache, '/', home);
      }
    } catch {
      // Installation should still succeed if the network is temporarily unavailable.
    }

    await Promise.allSettled(STATIC_ASSETS.map(async (asset) => {
      const response = await fetch(new Request(asset, { cache: 'reload' }));
      await cacheResponse(cache, asset, response);
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('callsheet-manager-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        try {
          const response = await fetch(request);
          if (isSafeToCache(response)) await cacheResponse(cache, request, response);
          return response;
        } catch {
          return cached || new Response('', { status: 503, statusText: 'Offline' });
        }
      })());
    }
    return;
  }

  if (isBypassPath(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (
          isSafeToCache(response) &&
          (response.headers.get('content-type') || '').includes('text/html')
        ) {
          const cache = await caches.open(CACHE_NAME);
          await cacheResponse(cache, '/', response);
        }
        return response;
      } catch {
        const cachedHome = await caches.match('/');
        if (cachedHome) return cachedHome;
        return new Response(OFFLINE_HTML, {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      }
    })());
    return;
  }

  const isCacheableStatic =
    url.pathname.startsWith('/assets/') ||
    STATIC_ASSETS.includes(url.pathname);

  if (!isCacheableStatic) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    try {
      const response = await fetch(request);
      if (isSafeToCache(response)) await cacheResponse(cache, request, response);
      return response;
    } catch {
      return cached || new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
