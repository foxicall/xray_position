import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { anatomyFor, radiographFor } from './src/data/assets.ts';
import { core } from './src/data/core.ts';

const coreFiles = [
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'fonts/ibm-plex-sans-latin.woff2',
  ...core.flatMap(({ id }) => {
    const anatomy = anatomyFor(id);
    const radiograph = radiographFor(id);
    if (!anatomy || !radiograph) throw new Error(`Missing core offline media for ${id}`);
    return [anatomy.model, anatomy.poster, anatomy.illustration, radiograph.file]
      .filter((file): file is string => Boolean(file))
      .map((file) => file.replace(/^\/+/, ''));
  }),
];

function positioningWorker(): Plugin {
  let root = '.';
  let publicDir = '';
  return {
    name: 'positioning-offline-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      root = config.root;
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      const worker = readFileSync(join(root, 'pwa/worker.js'), 'utf8');
      const version = createHash('sha256').update(worker).update(readFileSync(join(root, 'index.html')));
      const paths = new Set(['index.html']);

      for (const [fileName, output] of Object.entries(bundle)) {
        if (fileName.endsWith('.map') || fileName === 'sw.js') continue;
        paths.add(fileName);
        version.update(fileName).update(output.type === 'chunk' ? output.code : output.source);
      }

      for (const fileName of coreFiles) {
        paths.add(fileName);
        version.update(fileName).update(readFileSync(join(publicDir, fileName)));
      }

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const PACKAGE = ${JSON.stringify({
          version: version.digest('hex').slice(0, 20),
          files: [...paths].sort(),
        })};\n${worker}`,
      });
    },
  };
}

export default defineConfig({ plugins: [positioningWorker()] });
