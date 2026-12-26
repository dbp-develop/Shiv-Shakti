import { pinCategory, type Temple } from './schema';

export interface TempleGroup {
  id: string;
  titleKey: string;
  temples: Temple[];
}

const byName = (a: Temple, b: Temple) => a.name.en.localeCompare(b.name.en);

export function groupedTemples(temples: Temple[]): TempleGroup[] {
  const jyotirlingas = temples.filter((t) => t.type === 'jyotirlinga').sort(byName);
  const peethas51 = temples.filter((t) => t.lists.includes('peetha-nirnaya-51')).sort(byName);
  const otherPeethas = temples
    .filter((t) => t.type === 'shakti-peetha' && !t.lists.includes('peetha-nirnaya-51'))
    .sort(byName);
  return [
    { id: 'jyotirlingas', titleKey: 'browse.jyotirlingas', temples: jyotirlingas },
    { id: 'peethas51', titleKey: 'browse.peethas51', temples: peethas51 },
    { id: 'otherPeethas', titleKey: 'browse.otherPeethas', temples: otherPeethas },
  ].filter((g) => g.temples.length > 0);
}

export function regionsOf(temples: Temple[]): Array<{ region: string; count: number }> {
  const counts = new Map<string, number>();
  for (const t of temples) counts.set(t.location.region, (counts.get(t.location.region) ?? 0) + 1);
  return [...counts.entries()]
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => a.region.localeCompare(b.region));
}

export function templesInRegion(temples: Temple[], region: string): Temple[] {
  return temples.filter((t) => t.location.region === region).sort(byName);
}

export function shrineCount(n: number, oneKey: string, manyKey: string, t: (key: string, vars?: Record<string, string | number>) => string): string {
  return n === 1 ? t(oneKey) : t(manyKey, { n });
}

export function categoryKey(temple: Temple): string {
  const c = pinCategory(temple);
  return c === 'jyotirlinga' ? 'pins.jyotirlinga' : c === 'maha-peetha' ? 'pins.mahaPeetha' : 'pins.peetha';
}
