import { mkdir, writeFile } from 'node:fs/promises';
import { core } from '../src/data/core.ts';
import { expanded } from '../src/data/expanded.ts';
import { lessonsSchema, catalogSchema } from '../src/data/schema.ts';
import { anatomyAssets, imageAssets, anatomyFor, radiographFor } from '../src/data/assets.ts';
import { access } from 'node:fs/promises';

const all = lessonsSchema.parse([...core, ...expanded]);
const groups = new Map<string, Set<string>>();
for (const lesson of all) {
  const words = new Set<string>([lesson.center, lesson.direction, ...(radiographFor(lesson.id)?.landmarks ?? []).map(({ label }) => label)]);
  const detailed = lesson.steps.map(({ text }) => text).join('、');
  const keywords = [
    '旋轉', '側傾', '偽影', '置中', '截去', '重疊', '關節間隙', '呼吸', '活動', '外傷', '水平射線',
    '膝屈曲', '體重負荷', '站立', '肋膈角', '鎖骨', '髕骨', '腓骨頭', '齒突', '開口', '髂嵴',
    '曝光不足', '移動模糊', '內旋', '外旋', '變形', '翻轉', '截斷', '呼吸模糊', '肩影', '肺野', '肱骨頭', '舟狀骨', '踝穴', '液面', '肩胛骨', '股骨頸', '椎弓根', '椎間隙', '恥骨聯合',
  ];
  keywords.filter((keyword) => detailed.includes(keyword)).forEach((keyword) => words.add(keyword));
  groups.set(lesson.id, words);
}

const publicCatalog = catalogSchema.parse(all.map((lesson) => ({
  ...lesson,
  pro: !core.some(({ id }) => id === lesson.id),
  keywords: [...(groups.get(lesson.id) ?? [])],
})));
for (const lesson of all) {
  if (!anatomyFor(lesson.id)) throw new Error(`Missing anatomy for ${lesson.id}`);
}
const assetFiles = [
  ...Object.values(anatomyAssets).flatMap((asset) => asset ? [asset.model, asset.poster, asset.illustration] : []),
  ...Object.values(imageAssets).map((asset) => asset?.file),
].filter((file): file is string => Boolean(file));
await Promise.all([...new Set(assetFiles)].map((file) => {
  if (!/^\/media\/[a-zA-Z0-9._-]+$/.test(file)) throw new Error(`Invalid asset path: ${file}`);
  return access(new URL(`../public${file}`, import.meta.url));
}));

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
await writeFile(new URL('../src/data/catalog.generated.json', import.meta.url), JSON.stringify(publicCatalog, null, 2) + '\n');
console.log(`Validated ${all.length} positioning cases and ${new Set(assetFiles).size} licensed files.`);
