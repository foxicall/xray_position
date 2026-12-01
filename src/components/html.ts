import { icon } from './icons';

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);
export const link = (url: string, label: string) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${icon('link')}</a>`;

export function required<T extends Element = HTMLElement>(selector: string, root: ParentNode = document) {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}

export function imageSource(url: string) {
  const host = new URL(url).hostname;
  return host === 'commons.wikimedia.org' ? 'Commons' : host.endsWith('.ncbi.nlm.nih.gov') ? 'PubMed Central' : '素材來源';
}
