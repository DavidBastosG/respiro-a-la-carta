import { shuffle, type Rng } from './rng';

/** Random Latin square of side `n` (values 1..n, row-major), by randomized backtracking. */
export function latinSquare(rng: Rng, n: number): number[] {
  const grid = new Array<number>(n * n).fill(0);
  const rowUsed = new Array<number>(n).fill(0);
  const colUsed = new Array<number>(n).fill(0);
  const fill = (i: number): boolean => {
    if (i === n * n) return true;
    const r = Math.floor(i / n);
    const c = i % n;
    for (const v of shuffle(rng, Array.from({ length: n }, (_, k) => k))) {
      const b = 1 << v;
      if ((rowUsed[r] | colUsed[c]) & b) continue;
      rowUsed[r] |= b;
      colUsed[c] |= b;
      grid[i] = v + 1;
      if (fill(i + 1)) return true;
      rowUsed[r] &= ~b;
      colUsed[c] &= ~b;
    }
    return false;
  };
  fill(0);
  return grid;
}
