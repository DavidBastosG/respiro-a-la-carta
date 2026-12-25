/**
 * Mosaic (a.k.a. Fill-a-Pix): shade cells so that every number counts the shaded cells in the 3×3 block around it
 * (itself included; cells off the board don't count). Shading all numbers correctly reveals a picture.
 */
import { ANY, countBetween, deduce, isSingle, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, shuffle, type Rng } from '../../core/rng';

export interface MosaicPuzzle {
  size: number;
  /** Row-major: -1 = no number, otherwise 0..9. */
  clues: number[];
  /** Row-major, true = shaded. */
  solution: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '6', label: '6×6' },
  { id: '8', label: '8×8' },
  { id: '10', label: '10×10' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '8';

type Shape = Pick<MosaicPuzzle, 'size' | 'clues'>;

/** The cells of the 3×3 block around `i` that lie on the board. */
export function block(n: number, i: number): number[] {
  const out: number[] = [];
  const [r, c] = [Math.floor(i / n), i % n];
  for (let rr = Math.max(0, r - 1); rr <= Math.min(n - 1, r + 1); rr++) {
    for (let cc = Math.max(0, c - 1); cc <= Math.min(n - 1, c + 1); cc++) out.push(rr * n + cc);
  }
  return out;
}

function propagators(p: Shape): Propagator[] {
  return p.clues.flatMap((k, i) => (k < 0 ? [] : [countBetween(block(p.size, i), k)]));
}

const startDoms = (p: Shape): Doms => new Uint32Array(p.size * p.size).fill(ANY);

/** Checks that `grid` (true = shaded) satisfies every number. */
export function validate(p: Shape, grid: boolean[]): boolean {
  if (grid.length !== p.size * p.size) return false;
  return p.clues.every((k, i) => k < 0 || block(p.size, i).filter((j) => grid[j]).length === k);
}

/**
 * Human-style solver (no guessing): the counts of overlapping blocks, plus one-step lookahead (with `lookahead`).
 * `shaded` marks the cells known to be shaded; `lookaheads` counts the times the block counts alone got stuck.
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

/** A blobby random picture: noise smoothed by a few majority-vote passes. */
function randomPicture(rng: Rng, n: number): boolean[] {
  let grid = Array.from({ length: n * n }, () => rng() < 0.5);
  for (let pass = 0; pass < 2; pass++) {
    grid = grid.map((_, i) => {
      const cells = block(n, i);
      const on = cells.filter((j) => grid[j]).length;
      return on * 2 > cells.length || (on * 2 === cells.length && rng() < 0.5);
    });
  }
  return grid;
}

/** Easy gets back one number for every two it can't do without, so there is always more than one place to go on. */
const EASY_SPARE = 0.5;

/** Hard, by size: the lookaheads a grid must need, and how many grids to try before settling for the best seen. */
const HARD: Record<string, { lookaheads: number; tries: number }> = {
  '6': { lookaheads: 5, tries: 24 },
  '8': { lookaheads: 8, tries: 16 },
  '10': { lookaheads: 12, tries: 12 },
};

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Numbers are dropped in random order while the grid stays solvable: Easy by plain deductions only, Medium by plain
 * deductions and then, for the numbers still there, with lookahead; Hard with lookahead from the start, which leans
 * on it more, and it keeps trying pictures until one needs it often enough.
 */
export function generate(variant: string, seed: number): MosaicPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  let best: MosaicPuzzle | undefined;
  let most = -1;
  for (let tries = 0; ; ) {
    const solution = randomPicture(rng, n);
    const shadedShare = solution.filter(Boolean).length / (n * n);
    if (shadedShare < 0.3 || shadedShare > 0.7) continue;
    const all = solution.map((_, i) => block(n, i).filter((j) => solution[j]).length);
    const clues = all.slice();
    const p: MosaicPuzzle = { size: n, clues, solution, variant: size + difficulty, seed };
    if (!solveLogic(p, false).solved) continue;
    const thin = (lookahead: boolean): void => {
      for (const i of shuffle(rng, Array.from({ length: n * n }, (_, k) => k))) {
        if (clues[i] < 0) continue;
        clues[i] = -1;
        if (!solveLogic(p, lookahead).solved) clues[i] = all[i];
      }
    };
    if (difficulty !== 'h') thin(false);
    if (difficulty === 'e') {
      const dropped = shuffle(rng, clues.flatMap((k, i) => (k < 0 ? [i] : [])));
      for (const i of dropped.slice(0, Math.round((n * n - dropped.length) * EASY_SPARE))) clues[i] = all[i];
    } else {
      thin(true);
    }
    if (countSolutions(p) !== 1) continue;
    if (difficulty !== 'h') return p;
    const { lookaheads } = solveLogic(p);
    if (lookaheads > most) [best, most] = [p, lookaheads];
    if (most >= HARD[size].lookaheads || ++tries === HARD[size].tries) return best!;
  }
}
