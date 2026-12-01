import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const base = process.argv[2] ?? '/xray_position/';
const publicPreview = process.argv[3] === '1';
assert.match(base, /^\/(?:[A-Za-z0-9._-]+\/)*$/);
const output = new URL('../dist/', import.meta.url);
const read = (file) => readFile(new URL(file, output), 'utf8');
const files = await readdir(new URL('assets/', output));
const javascript = files.filter((file) => file.endsWith('.js'));
assert(javascript.length > 0, 'No application JavaScript was built');

const [html, manifestJson, worker, ...scripts] = await Promise.all([
  read('index.html'), read('manifest.webmanifest'), read('sw.js'),
  ...javascript.map((file) => read(`assets/${file}`)),
]);

assert(html.includes(`href="${base}manifest.webmanifest"`), 'Manifest link has a mismatched base path');
assert(html.includes(`src="${base}assets/`), 'App bundle has a mismatched base path');
const manifest = JSON.parse(manifestJson);
assert.equal(manifest.lang, 'zh-TW');
assert.equal(manifest.scope, './');
assert.equal(manifest.start_url, './');
assert.equal(manifest.display, 'standalone');
assert(manifest.icons.some((icon) => icon.sizes === '192x192'));
assert(manifest.icons.some((icon) => icon.sizes === '512x512'));
const precache = JSON.parse(worker.slice('const PACKAGE = '.length, worker.indexOf(';\n')));
for (const name of ['index.html', 'manifest.webmanifest', 'media/chest-pa.jpg', 'media/knee-ap.jpg',
  'media/chest-bones.webp', 'media/knee-bones.webp', 'media/chest-bones.glb', 'media/knee-bones.glb']) {
  assert(precache.files.includes(name), `Missing precache entry: ${name}`);
}
const expanded = javascript.filter((name) => name.startsWith('expanded-'));
assert.equal(expanded.length, publicPreview ? 1 : 0,
  publicPreview ? 'Missing public preview lessons' : 'Expanded lessons must stay out of the free edition');
assert(scripts.every((code) => !/\/api\/(?:billing|content\/pro)/.test(code)), 'Account or payment endpoint is present in Pages');

console.log(`Verified static PWA artifact for ${base}: install manifest, core offline media, and ${publicPreview ? 'all-case public preview' : 'free edition'} with no account endpoints.`);
