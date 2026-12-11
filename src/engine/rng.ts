/**
 * Deterministic Seeded PRNG (Mulberry32) for Daily Seed Mode & Reproducible Simulation.
 * Zero Math.random() inside core simulation when using these helpers.
 */

export function hashSeed(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

export function getDailySeedKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `HARIAN-${y}-${m}-${d}`;
}

export function makeRandomSeedKey(): string {
  const a = Math.floor(Math.random() * 0xffffffff)
    .toString(36)
    .toUpperCase()
    .padStart(6, '0');
  const b = (Date.now() & 0xffffff).toString(36).toUpperCase();
  return `BEBAS-${a}-${b}`;
}

export interface RngHolder {
  rngState: number;
}

/** Advances Mulberry32 state in place on the holder and returns [0, 1). */
export function rngFloat(holder: RngHolder): number {
  let t = (holder.rngState = (holder.rngState + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function rngInt(holder: RngHolder, min: number, max: number): number {
  if (max <= min) return min;
  return Math.floor(rngFloat(holder) * (max - min + 1)) + min;
}

export function rngPick<T>(holder: RngHolder, arr: readonly T[]): T {
  return arr[Math.floor(rngFloat(holder) * arr.length)];
}

export function rngUid(holder: RngHolder, prefix: string): string {
  const n1 = Math.floor(rngFloat(holder) * 0xffffff).toString(36);
  const n2 = Math.floor(rngFloat(holder) * 0xffffff).toString(36);
  return `${prefix}_${n1}_${n2}`;
}

export function makeRandFn(holder: RngHolder): () => number {
  return () => rngFloat(holder);
}
