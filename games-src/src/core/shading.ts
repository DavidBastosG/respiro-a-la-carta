import { gridNeighbours } from './csp';
import { shuffle, type Rng } from './rng';

/**
 * Random shading of an n×n grid for the games whose shaded cells never touch side by side and leave the rest in
 * one piece (Hitori, Kuromasu). Shades cells in random order until `min` to `min + span` of the grid is shaded,
 * skipping any that would touch another or cut the unshaded cells apart.
 */
export function randomShading(rng: Rng, n: number, min: number, span: number): boolean[] {
  const nbrs = gridNeighbours(n, n);
  const shaded = new Array<boolean>(n * n).fill(false);
  const target = Math.round(n * n * (min + span * rng()));
  let count = 0;
  const connectedWithout = (x: number): boolean => {
    // Any unshaded cell will do to flood from; a fixed one stops working as soon as it gets shaded.
    const start = shaded.findIndex((s, j) => !s && j !== x);
    const seen = new Uint8Array(n * n);
    seen[start] = 1;
    const stack = [start];
    let reached = 1;
    while (stack.length > 0) {
      for (const j of nbrs[stack.pop()!]) {
        if (j === x || shaded[j] || seen[j]) continue;
        seen[j] = 1;
        reached++;
        stack.push(j);
      }
    }
    return reached === n * n - count - 1;
  };
  for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
    if (count >= target) break;
    if (nbrs[i].some((j) => shaded[j]) || !connectedWithout(i)) continue;
    shaded[i] = true;
    count++;
  }
  return shaded;
}
