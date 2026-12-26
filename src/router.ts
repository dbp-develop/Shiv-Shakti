import { signal } from '@preact/signals';

export type Route =
  | { kind: 'map' }
  | { kind: 'browse' }
  | { kind: 'regions' }
  | { kind: 'region'; id: string }
  | { kind: 'planner' }
  | { kind: 'temple'; id: string };

const RESERVED = new Set(['browse', 'regions', 'region', 'planner']);

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (!raw) return { kind: 'map' };
  const parts = raw.split('/').filter(Boolean);
  const head = safeDecode(parts[0] ?? '');
  if (head === 'browse' && parts.length === 1) return { kind: 'browse' };
  if (head === 'regions' && parts.length === 1) return { kind: 'regions' };
  if (head === 'planner' && parts.length === 1) return { kind: 'planner' };
  if (head === 'region' && parts[1]) return { kind: 'region', id: safeDecode(parts.slice(1).join('/')) };
  // Temple ids stay `#/<id>` so existing deep links keep working.
  if (!RESERVED.has(head) || parts.length > 1) return { kind: 'temple', id: safeDecode(raw) };
  return { kind: 'temple', id: head };
}

export function routeHash(r: Route): string {
  switch (r.kind) {
    case 'map':
      return '#/';
    case 'browse':
      return '#/browse';
    case 'regions':
      return '#/regions';
    case 'planner':
      return '#/planner';
    case 'region':
      return `#/region/${encodeURIComponent(r.id)}`;
    case 'temple':
      return `#/${encodeURIComponent(r.id)}`;
  }
}

const current = (): string => (typeof location === 'undefined' ? '' : location.hash);

export const route = signal<Route>(parseRoute(current()));

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    route.value = parseRoute(location.hash);
  });
}

/** Sets the URL hash and the route together (the hashchange that follows is then a no-op). */
export function navigate(r: Route): void {
  route.value = r;
  const h = routeHash(r);
  if (typeof location !== 'undefined' && location.hash !== h) location.hash = h;
}
