import { signal } from '@preact/signals';

const KEY = 'planner';

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((x): x is string => typeof x === 'string' && x.length > 0);
    return [...new Set(ids)];
  } catch {
    return [];
  }
}

function write(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable: the plan stays in memory for this visit */
  }
}

export const planner = signal<string[]>(typeof localStorage === 'undefined' ? [] : read());

function commit(ids: string[]): void {
  planner.value = ids;
  write(ids);
}

export function reloadPlanner(): void {
  planner.value = typeof localStorage === 'undefined' ? [] : read();
}

export function inPlanner(id: string): boolean {
  return planner.value.includes(id);
}

export function addToPlanner(id: string): void {
  if (!id || planner.value.includes(id)) return;
  commit([...planner.value, id]);
}

export function removeFromPlanner(id: string): void {
  commit(planner.value.filter((x) => x !== id));
}

export function movePlanner(id: string, dir: -1 | 1): void {
  const ids = [...planner.value];
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  commit(ids);
}

export function clearPlanner(): void {
  commit([]);
}

/** Drop ids that no longer match a loaded temple. An empty catalogue means content failed to load, so leave the saved plan alone. */
export function prunePlanner(known: Iterable<string>): void {
  const set = new Set(known);
  if (set.size === 0) return;
  const next = planner.value.filter((id) => set.has(id));
  if (next.length !== planner.value.length) commit(next);
}
