import { lessonsSchema, type Lesson, type Region } from './schema';
import type { Entitlement } from '../components/billing';

const prefix = 'xray-position/pack/';
export interface ContentEntitlement extends Entitlement {
  publicPreview?: boolean;
}

function scopeOf(entitlement: ContentEntitlement) {
  return entitlement.qa ? 'qa' : entitlement.scope;
}
export const supportsContentPack = (entitlement: ContentEntitlement) => Boolean(scopeOf(entitlement));

export async function loadPro(entitlement: ContentEntitlement): Promise<Lesson[]> {
  if (entitlement.status !== 'active') return [];
  if (import.meta.env.VITE_READONLY_DEPLOY === '1') {
    if (import.meta.env.VITE_READONLY_PUBLIC_PREVIEW === '1' && entitlement.publicPreview) {
      return lessonsSchema.parse((await import('./expanded')).expanded);
    }
    if (import.meta.env.VITE_READONLY_FIXTURE === '1' && entitlement.qa) {
      return lessonsSchema.parse((await import('./expanded')).expanded);
    }
    return [];
  }
  if ((import.meta.env.DEV || import.meta.env.VITE_BILLING_QA === '1') && entitlement.qa) {
    return lessonsSchema.parse((await import('./expanded')).expanded);
  }
  const response = await fetch('/api/content/pro', {
    credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(14_000),
  });
  if (response.status === 401 || response.status === 403) throw new Error('access');
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('network');
  return lessonsSchema.parse((await response.json()).cases);
}

export function cacheContentPack(region: Region, lessons: Lesson[], entitlement: ContentEntitlement) {
  const scope = scopeOf(entitlement);
  if (entitlement.status !== 'active' || !scope) return false;
  try {
    localStorage.setItem(`${prefix}${scope}/${region}`, JSON.stringify(lessons.filter((lesson) => lesson.region === region)));
    return true;
  } catch {
    return false;
  }
}

export function clearContentPacks(entitlement: ContentEntitlement) {
  const scope = scopeOf(entitlement);
  if (!scope) return;
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(`${prefix}${scope}/`)) localStorage.removeItem(key);
  } catch {
    // The browser may deny storage.
  }
}

export function offlineLessons(entitlement: ContentEntitlement): Lesson[] {
  const scope = scopeOf(entitlement);
  if (entitlement.status !== 'active' || !scope) return [];
  try {
    const documents = Object.keys(localStorage).filter((key) => key.startsWith(`${prefix}${scope}/`));
    return documents.flatMap((key) => {
      const result = lessonsSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? '[]'));
      return result.success ? result.data : [];
    });
  } catch {
    return [];
  }
}
