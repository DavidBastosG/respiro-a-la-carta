/**
 * Kuromasu: shade some cells. Each number says how many cells you can see from it, itself included, looking along
 * its row and column until a shaded cell or the edge. Shaded cells never touch side by side, numbered cells are never
 * shaded, and all unshaded cells form one connected area.
 */
import { ANY, connectedGroup, deduce, gridNeighbours, isSingle, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, shuffle } from '../../core/rng';
import { randomShading } from '../../core/shading';

export interface KuromasuPuzzle {
  size: number;
  /** Row-major, 0 = no number. */
  clues: number[];
  /** Row-major, true = shaded. */
  solution: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '7', label: '7×7' },
  { id: '9', label: '9×9' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '7';

type Shape = Pick<KuromasuPuzzle, 'size' | 'clues'>;
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function propagators(p: Shape): Propagator[] {
  const n = p.size;
  const o = gridNeighbours(n, n);
  const props: Propagator[] = [];
  // Shaded cells have only unshaded neighbours.
  props.push((d) => {
    for (let i = 0; i < n * n; i++) {
      if (d[i] !== YES) continue;
      for (const j of o[i]) {
        if (d[j] === YES) return false;
        d[j] &= NO;
      }
    }
    return true;
  });
  // Numbers: the lengths seen in the four directions add up to the number minus one.
  p.clues.forEach((k, i) => {
    if (!k) return;
    const [r, c] = [Math.floor(i / n), i % n];
    const rays = DIRS.map(([dr, dc]) => {
      const cells: number[] = [];
      for (let rr = r + dr, cc = c + dc; rr >= 0 && rr < n && cc >= 0 && cc < n; rr += dr, cc += dc) cells.push(rr * n + cc);
      return cells;
    });
    props.push((d) => {
      const min: number[] = [];
      const max: number[] = [];
      for (const ray of rays) {
        let lo = 0;
        while (lo < ray.length && d[ray[lo]] === NO) lo++;
        let hi = lo;
        while (hi < ray.length && d[ray[hi]] !== YES) hi++;
        min.push(lo);
        max.push(hi);
      }
      const sumMin = min.reduce((a, b) => a + b, 0);
      const sumMax = max.reduce((a, b) => a + b, 0);
      const need = k - 1;
      if (sumMin > need || sumMax < need) return false;
      rays.forEach((ray, q) => {
        const lower = need - (sumMax - max[q]);
        const upper = need - (sumMin - min[q]);
        for (let m = 0; m < lower && m < ray.length; m++) d[ray[m]] &= NO;
        // The run can't be longer than `upper`: the cell after it is shaded when the run reaches it.
        if (upper < ray.length && min[q] >= upper) d[ray[upper]] &= YES;
      });
      return true;
    });
  });
  props.push(connectedGroup(o, 0));
  return props;
}

function startDoms(p: Shape): Doms {
  return Uint32Array.from(p.clues, (k) => (k ? NO : ANY));
}

/** Cells visible from `i` (itself included) when `grid` (true = shaded) is placed. */
function seen(n: number, grid: boolean[], i: number): number {
  let count = 1;
  const [r, c] = [Math.floor(i / n), i % n];
  for (const [dr, dc] of DIRS) {
    for (let rr = r + dr, cc = c + dc; rr >= 0 && rr < n && cc >= 0 && cc < n && !grid[rr * n + cc]; rr += dr, cc += dc) count++;
  }
  return count;
}

/** Checks that `grid` (true = shaded) is a complete, valid solution. */
export function validate(p: Shape, grid: boolean[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  for (let i = 0; i < n * n; i++) {
    if (p.clues[i] && (grid[i] || seen(n, grid, i) !== p.clues[i])) return false;
    if (grid[i] && ((i % n < n - 1 && grid[i + 1]) || (i + n < n * n && grid[i + n]))) return false;
  }
  const start = grid.indexOf(false);
  if (start < 0) return false;
  const reached = new Set([start]);
  const stack = [start];
  while (stack.length > 0) {
    const i = stack.pop()!;
    const [r, c] = [Math.floor(i / n), i % n];
    for (const [dr, dc] of DIRS) {
      const [rr, cc] = [r + dr, c + dc];
      const j = rr * n + cc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n && !grid[j] && !reached.has(j)) {
        reached.add(j);
        stack.push(j);
      }
    }
  }
  return reached.size === grid.filter((s) => !s).length;
}

/**
 * Human-style solver (no guessing): visibility counts, no touching shaded cells, connected white area, plus (with
 * `lookahead`) one-step lookahead. `shaded` marks the cells known to be shaded; `lookaheads` counts the times the
 * plain deductions got stuck.
 */
export function solveLogic(p: Shape, lookahead = true): { solved: boolean; shaded: boolean[]; lookaheads: number } {
  const d = startDoms(p);
  const { ok, lookaheads } = deduce(d, propagators(p), lookahead);
  const shaded = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every(isSingle) && validate(p, shaded), shaded, lookaheads };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** How much of the grid is shaded: this much, plus up to `SHADE_SPAN` more. */
const SHADE_MIN = 0.2;
const SHADE_SPAN = 0.08;

/** Easy gets back one number for every two it can't do without, so there is always more than one place to go on. */
const EASY_SPARE = 0.5;

/** Medium, by size: the most lookaheads a grid may need. It needs at least one. */
export const MEDIUM: Record<string, number> = { '5': 3, '7': 5, '9': 8 };

/** Hard, by size: the lookaheads a grid must need, and how many grids to try before settling for the best seen. */
const HARD: Record<string, { lookaheads: number; tries: number }> = {
  '5': { lookaheads: 5, tries: 16 },
  '7': { lookaheads: 15, tries: 8 },
  '9': { lookaheads: 24, tries: 4 },
};

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Numbers are dropped in random order while the grid stays solvable: by plain deductions for Easy, with lookahead
 * for Medium and Hard. Medium keeps the numbers that would make it need lookahead more often than `MEDIUM`, and Hard
 * keeps trying shadings until one needs it often enough.
 */
export function generate(variant: string, seed: number): KuromasuPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const lookahead = difficulty !== 'e';
  const cap = difficulty === '' ? MEDIUM[size] : Infinity;
  const rng = mulberry32(seed);
  let best: KuromasuPuzzle | undefined;
  let most = -1;
  for (let tries = 0; ; ) {
    const solution = randomShading(rng, n, SHADE_MIN, SHADE_SPAN);
    const all = solution.map((s, i) => (s ? 0 : seen(n, solution, i)));
    const clues = all.slice();
    const p: KuromasuPuzzle = { size: n, clues, solution, variant: size + difficulty, seed };
    if (!solveLogic(p, lookahead).solved) continue;
    for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
      if (!clues[i]) continue;
      clues[i] = 0;
      const { solved, lookaheads } = solveLogic(p, lookahead);
      if (!solved || lookaheads > cap) clues[i] = all[i];
    }
    if (difficulty === 'e') {
      const dropped = shuffle(rng, clues.flatMap((k, i) => (k || solution[i] ? [] : [i])));
      for (const i of dropped.slice(0, Math.round(clues.filter(Boolean).length * EASY_SPARE))) clues[i] = all[i];
    }
    if (countSolutions(p) !== 1) continue;
    if (difficulty === 'e') return p;
    const { lookaheads } = solveLogic(p);
    if (difficulty === '') {
      if (lookaheads > 0) return p;
      continue;
    }
    if (lookaheads > most) [best, most] = [p, lookaheads];
    if (most >= HARD[size].lookaheads || ++tries === HARD[size].tries) return best!;
  }
}
