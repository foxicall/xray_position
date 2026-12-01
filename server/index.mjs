import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { billingConfig, createBilling, json, RequestError } from './billing.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const defaultDbPath = fileURLToPath(new URL('./private/billing.sqlite', import.meta.url));
const types = new Map([
  ['.avif', 'image/avif'],
  ['.css', 'text/css; charset=utf-8'],
  ['.glb', 'model/gltf-binary'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'],
]);

function isInside(root, file) {
  const rel = relative(root, file);
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

async function staticResponse(request, response, url, root) {
  if (request.method !== 'GET' && request.method !== 'HEAD') throw new RequestError(405, '此操作需要 GET。');
  let requested;
  try {
    requested = decodeURIComponent(url.pathname);
  } catch {
    throw new RequestError(400, '網址格式無效。');
  }
  const path = resolve(root, `.${requested === '/' ? '/index.html' : requested}`);
  if (!isInside(root, path)) throw new RequestError(404, '找不到檔案。');
  let real;
  let info;
  try {
    real = await realpath(path);
    info = await stat(real);
  } catch {
    throw new RequestError(404, '找不到檔案。');
  }
  if (!isInside(root, real) || !info.isFile()) throw new RequestError(404, '找不到檔案。');
  const hashedAsset = /^\/assets\/[^/]+-[a-z\d_-]{8,}\.(js|css)$/i.test(requested);
  response.writeHead(200, {
    'Content-Type': types.get(extname(real).toLowerCase()) ?? 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': hashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (request.method === 'HEAD') {
    response.end();
  } else {
    const stream = createReadStream(real);
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  }
}

async function loadProCases() {
  const content = await import('../src/data/expanded.ts');
  if (!Array.isArray(content.expanded)) throw new Error('Could not load Pro cases.');
  return content.expanded;
}

export async function makeServer({
  env = process.env,
  staticDir = dist,
  proCases = loadProCases,
  fetcher,
  now,
  onError = () => {},
} = {}) {
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be in 1–65535.');
  const base = `http://localhost:${port}`;
  const canonicalStatic = await realpath(staticDir);
  const config = billingConfig(env, base, defaultDbPath);
  if (config.path !== ':memory:') {
    const absoluteDb = resolve(config.path);
    const databaseDirectory = resolve(absoluteDb, '..');
    const canonicalDbDir = await realpath(databaseDirectory).catch(() => databaseDirectory);
    if ([absoluteDb, join(canonicalDbDir, relative(databaseDirectory, absoluteDb))].some((path) => isInside(canonicalStatic, path))) {
      throw new Error('BILLING_DB_PATH must be outside the served directory.');
    }
  }
  const billing = createBilling(config, { fetcher, now });
  const server = createServer(async (request, response) => {
    response.setHeader('X-Frame-Options', 'DENY');
    if (config.secure) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(request.url ?? '/', config.origin);
      if (await billing.route(request, response, url, proCases)) return;
      if (url.pathname.startsWith('/api/')) throw new RequestError(404, '找不到服務。');
      await staticResponse(request, response, url, canonicalStatic);
    } catch (error) {
      if (response.headersSent) {
        response.destroy();
      } else if (error instanceof RequestError) {
        json(response, { error: error.message }, error.status);
      } else {
        onError(error);
        json(response, { error: '服務暫時無法使用，請稍後重試。' }, 502);
      }
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.on('close', () => billing.close());
  return { server, port };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { server, port } = await makeServer({
    onError: (error) => console.error('Request failed:', error instanceof Error ? error.name : 'Unknown error'),
  });
  const host = process.env.HOST ?? '0.0.0.0';
  server.listen(port, host, () => console.log(`投照筆記 listening on ${host}:${port}`));
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close());
}
