import { z } from 'zod';
import { anatomy } from './anatomy.ts';
import { radiographs } from './radiographs.ts';
import { anatomySchema, radiographSchema, type AnatomyRecord, type RadiographRecord } from './schema.ts';

export const anatomyAssets: Record<string, AnatomyRecord | undefined> = z.record(z.string(), anatomySchema).parse(anatomy);
export const imageAssets: Record<string, RadiographRecord | undefined> = z.record(z.string(), radiographSchema).parse(radiographs);
const anatomyByPrefix: Record<string, string> = {
  skull: 'skull', face: 'skull', sinuses: 'skull', mandible: 'skull',
  cspine: 'cervical-spine', chest: 'chest', ribs: 'chest', tspine: 'thoracic-spine',
  abdomen: 'abdomen', pelvis: 'pelvis', lspine: 'lumbar-spine', sacrum: 'sacrum',
  hand: 'hand', finger: 'hand', wrist: 'wrist', forearm: 'forearm', elbow: 'elbow', humerus: 'humerus',
  shoulder: 'shoulder', clavicle: 'clavicle', ac: 'clavicle', hip: 'hip',
  knee: 'knee', patella: 'knee', tibfib: 'tibia', ankle: 'ankle', foot: 'foot', calcaneus: 'foot',
};

export const anatomyFor = (id: string) => anatomyAssets[anatomyByPrefix[id.split('-')[0]]];
export const radiographFor = (id: string) => imageAssets[id];
export const resourceURL = (file: string) => `${import.meta.env.BASE_URL}${file.replace(/^\/+/, '')}`;
export function mediaFor(id: string) {
  const bone = anatomyFor(id);
  const image = radiographFor(id);
  return [bone?.model, bone?.illustration, bone?.poster, image?.file].filter((item): item is string => !!item).map(resourceURL);
}
