/* PACKAGE is populated from the production bundle by the Vite build. */
const scope = new URL(self.registration.scope);
const cachePrefix = `xray-position:${scope.href}:`;
const shellPrefix = `${cachePrefix}shell:`;
const shellCache = shellPrefix + PACKAGE.version;
const mediaCache = `${cachePrefix}media`;
const index = new URL('index.html', scope);
const shellFiles = new Set(PACKAGE.files.map((file) => new URL(file, scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(
    [...shellFiles].map((url) => new Request(url, { cache: 'reload' })),
  )));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(shellPrefix) && name !== shellCache)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

function mediaUrl(input) {
  try {
    const url = new URL(input, scope);
    if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return null;
    const relative = url.pathname.slice(scope.pathname.length);
    if (!/^(media|assets)\/.+\.(avif|gltf|glb|jpe?g|obj|png|webp|svg)$/i.test(relative)) return null;
    if (url.search || url.hash || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function canStore(response) {
  const contentType = response.headers.get('content-type') || '';
  const cacheControl = response.headers.get('cache-control') || '';
  return response.status === 200 && !response.redirected &&
    !contentType.includes('text/html') && !/\b(private|no-store)\b/i.test(cacheControl);
}

async function cachedShell(url, fallback) {
  return (await caches.open(shellCache)).match(url).then((response) => response || fallback());
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('Range')) return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === index.pathname)) {
    event.respondWith(cachedShell(index.href, () => fetch(request)));
    return;
  }
  if (shellFiles.has(url.href)) {
    event.respondWith(cachedShell(url.href, () => fetch(request)));
    return;
  }
  if (!mediaUrl(url.href)) return;

  const cachePromise = caches.open(mediaCache);
  const cached = cachePromise.then((cache) => cache.match(request));
  const fresh = fetch(request);
  event.waitUntil(Promise.all([cachePromise, fresh]).then(async ([cache, response]) => {
    if (canStore(response)) await cache.put(request, response.clone());
  }).catch(() => {}));
  event.respondWith(cached.then((existing) => existing || fresh));
});

function reply(port, type, progress = {}) {
  port.postMessage({ type, ...progress });
}

async function processPack(data, port) {
  const urls = data.urls.map(mediaUrl);
  if (urls.some((url) => url === null)) throw new Error('離線清單含有無法儲存的素材。');
  const unique = [...new Set(urls)];
  const total = unique.length;
  const shell = await caches.open(shellCache);
  const media = await caches.open(mediaCache);
  const checked = await Promise.all(unique.map(async (url) => ({
    url,
    cached: Boolean((await shell.match(url)) || (await media.match(url))),
  })));
  let cached = checked.filter((item) => item.cached).length;
  reply(port, 'progress', { cached, total });
  if (data.type === 'pack-save') {
    const missing = checked.filter((item) => !item.cached);
    const concurrency = 4;
    for (let index = 0; index < missing.length; index += concurrency) {
      const batch = missing.slice(index, index + concurrency);
      const results = await Promise.allSettled(batch.map(async ({ url }) => {
        let response;
        try {
          response = await fetch(url);
        } catch {
          throw new Error('無法下載素材。請確認連線後重試。');
        }
        if (!canStore(response)) throw new Error('有素材無法下載。請確認連線後重試。');
        await media.put(url, response);
        cached += 1;
        reply(port, 'progress', { cached, total });
      }));
      const failure = results.find((result) => result.status === 'rejected');
      if (failure) throw failure.reason;
    }
  }
  reply(port, 'done', { cached, total });
}

self.addEventListener('message', (event) => {
  const { data } = event;
  const [port] = event.ports;
  if (!port || !data || !['pack-status', 'pack-save'].includes(data.type)) return;
  if (!Array.isArray(data.urls) || data.urls.length > 500 || data.urls.some((url) => typeof url !== 'string')) {
    reply(port, 'error', { message: '離線素材清單有誤。' });
    return;
  }
  event.waitUntil(processPack(data, port).catch((error) => reply(port, 'error', {
    message: error?.name === 'QuotaExceededError'
      ? '裝置空間不足。請釋出空間後重試。'
      : error?.message || '無法儲存離線教材。',
  })));
});
