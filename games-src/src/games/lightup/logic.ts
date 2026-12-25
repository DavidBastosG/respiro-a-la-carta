/**
 * Light Up: place bulbs on white cells so that every white cell is lit (a bulb lights its own cell and shines along
 * its row and column until a wall), no bulb is lit by another, and every numbered wall has exactly that many bulbs on
 * its four orthogonal neighbours.
 */
import { ANY, countBetween, fixpoint, gridNeighbours, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, shuffle } from '../../core/rng';

/** Clue values per cell: `WHITE` for a floor cell, `BLANK` for a wall without a number, 0..4 for a numbered wall. */
export const WHITE: number = -2;
export const BLANK: number = -1;

export interface LightUpPuzzle {
  size: number;
  clues: number[];
  /** Row-major, true = bulb. */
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

/** Cells lit by a bulb at `i` (itself included): along its row and column until a wall. */
export function sight(n: number, clues: ArrayLike<number>, i: number): number[] {
  const out = [i];
  const r = Math.floor(i / n);
  const c = i % n;
  for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    for (let rr = r + dr, cc = c + dc; rr >= 0 && rr < n && cc >= 0 && cc < n && clues[rr * n + cc] === WHITE; rr += dr, cc += dc) {
      out.push(rr * n + cc);
    }
  }
  return out;
}

type Shape = Pick<LightUpPuzzle, 'size' | 'clues'>;

/**
 * The propagators (human deductions) for a puzzle. `walls` are the wall numbers and "two bulbs never see each other";
 * `light` is "someone must light every cell", one propagator per white cell that sees another.
 */
function propagators(p: Shape): { walls: Propagator[]; light: Propagator[] } {
  const n = p.size;
  const o = gridNeighbours(n, n);
  const walls: Propagator[] = [];
  const light: Propagator[] = [];
  const done = new Set<string>();
  for (let i = 0; i < n * n; i++) {
    if (p.clues[i] === WHITE) {
      const view = sight(n, p.clues, i);
      // Someone must light every white cell. One that sees no other takes no finding: it holds a bulb.
      (view.length > 1 ? light : walls).push(countBetween(view, 1, view.length));
      // Two bulbs never see each other: at most one per straight run of white cells.
      for (const dir of [1, n]) {
        const run = view.filter((j) => (dir === 1 ? Math.floor(j / n) === Math.floor(i / n) : j % n === i % n));
        const key = Math.min(...run) + ':' + dir;
        if (run.length > 1 && !done.has(key)) {
          done.add(key);
          walls.push(countBetween(run, 0, 1));
        }
      }
    } else if (p.clues[i] >= 0) {
      walls.push(countBetween(o[i].filter((j) => p.clues[j] === WHITE), p.clues[i]));
    }
  }
  return { walls, light };
}

const open = (d: Doms): number => d.reduce((count, m) => count + (m === ANY ? 1 : 0), 0);

/** Runs the `walls` deductions to exhaustion, then one `light` deduction each time they run dry (`stuck` times). */
function deduce(p: Shape, d: Doms): { ok: boolean; stuck: number } {
  const { walls, light } = propagators(p);
  for (let stuck = 0; ; stuck++) {
    if (!fixpoint(d, walls)) return { ok: false, stuck };
    const before = open(d);
    for (const prop of light) {
      if (!prop(d)) return { ok: false, stuck };
      if (open(d) < before) break;
    }
    if (open(d) === before) return { ok: true, stuck };
  }
}

function startDoms(p: Shape): Doms {
  const d = new Uint32Array(p.size * p.size).fill(ANY);
  p.clues.forEach((c, i) => {
    if (c !== WHITE) d[i] = NO;
  });
  return d;
}

/** Checks that `grid` (true = bulb) is a complete, valid solution. */
export function validate(p: Shape, grid: boolean[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  const lit = new Array<number>(n * n).fill(0);
  for (let i = 0; i < n * n; i++) {
    if (!grid[i]) continue;
    if (p.clues[i] !== WHITE) return false;
    for (const j of sight(n, p.clues, i)) lit[j]++;
  }
  for (let i = 0; i < n * n; i++) {
    if (p.clues[i] === WHITE) {
      if (lit[i] === 0) return false;
      if (grid[i] && lit[i] > 1) return false;
    } else if (p.clues[i] >= 0) {
      const r = Math.floor(i / n);
      const c = i % n;
      let bulbs = 0;
      if (r > 0 && grid[i - n]) bulbs++;
      if (r < n - 1 && grid[i + n]) bulbs++;
      if (c > 0 && grid[i - 1]) bulbs++;
      if (c < n - 1 && grid[i + 1]) bulbs++;
      if (bulbs !== p.clues[i]) return false;
    }
  }
  return true;
}

/**
 * Human-style solver (no guessing). `bulbs` marks the cells known to hold a bulb; `stuck` is how many times the wall
 * numbers and "two bulbs never see each other" ran dry and a cell that only one bulb could light got them going again.
 */
export function solveLogic(p: Shape): { solved: boolean; bulbs: boolean[]; stuck: number } {
  const d = startDoms(p);
  const { ok, stuck } = deduce(p, d);
  const bulbs = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, bulbs), bulbs, stuck };
}

/** Whether `solveLogic` solves the puzzle, without keeping count: the generator asks this over and over. */
function solvable(p: Shape): boolean {
  const d = startDoms(p);
  const { walls, light } = propagators(p);
  return fixpoint(d, [...walls, ...light]) && d.every((m) => m !== ANY) && validate(p, Array.from(d, (m) => m === YES));
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  const { walls, light } = propagators(p);
  return search(startDoms(p), [...walls, ...light], (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** Most times the solver may get stuck on an Easy puzzle. */
export const EASY_STUCK = 1;
/** Layouts tried for an Easy puzzle before allowing it to get stuck once more. */
const EASY_PATIENCE = 600;
/** Times the solver must get stuck on a Hard puzzle of each size: about what one Medium puzzle in ten reaches. */
export const HARD_STUCK: Record<number, number> = { 6: 5, 8: 7, 10: 10 };
/** Puzzles made for a Hard one before settling for the one that got the solver stuck most. */
const HARD_CANDIDATES = 40;

interface Level {
  /** Share of the walls to stop thinning the numbers at. */
  numbered: number;
  /** Most times the solver may get stuck, even before the numbers are thinned. */
  maxStuck: number;
  /** Fewest times it must. */
  minStuck: (n: number) => number;
}

/**
 * What each difficulty (by variant suffix) asks of a puzzle. Easy keeps most wall numbers and nearly every bulb
 * follows from them; Medium thins the numbers as far as they go; Hard does too and keeps a puzzle only if the
 * numbers run dry `HARD_STUCK` times.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: { numbered: 0.7, maxStuck: EASY_STUCK, minStuck: () => 0 },
  '': { numbered: 0, maxStuck: Infinity, minStuck: () => 0 },
  h: { numbered: 0, maxStuck: Infinity, minStuck: (n) => HARD_STUCK[n] },
};

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely: random walls and bulbs, every wall
 * numbered, then the numbers thinned as far as the difficulty allows. Deterministic per (variant, seed); the variant
 * is a size followed by a difficulty suffix (see `VARIANTS`).
 */
export function generate(variant: string, seed: number): LightUpPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const level = LEVELS[difficulty];
  const target = level.minStuck(n);
  const rng = mulberry32(seed);
  const o = gridNeighbours(n, n);
  let best: LightUpPuzzle | undefined;
  let reached = -1;
  // Only puzzles that fall short of a Hard target count as candidates; the others are returned on the spot.
  for (let attempt = 0, candidates = 0; candidates < HARD_CANDIDATES; attempt++) {
    const density = 0.16 + 0.1 * rng();
    const clues = Array.from({ length: n * n }, () => (rng() < density ? BLANK : WHITE));
    const order = shuffle(rng, Array.from({ length: n * n }, (_, i) => i));
    // Bulbs go on cells that nothing lights yet, which keeps them from seeing each other.
    const lit = new Array<boolean>(n * n).fill(false);
    const bulbs = new Array<boolean>(n * n).fill(false);
    for (const i of order) {
      if (clues[i] !== WHITE || lit[i]) continue;
      bulbs[i] = true;
      for (const j of sight(n, clues, i)) lit[j] = true;
    }
    const walls = order.filter((i) => clues[i] === BLANK);
    if (walls.length < n) continue;
    for (const i of walls) clues[i] = o[i].filter((j) => bulbs[j]).length;
    const maxStuck = level.maxStuck + Math.floor(attempt / EASY_PATIENCE);
    const solves = (): boolean =>
      solvable({ size: n, clues }) && (maxStuck === Infinity || solveLogic({ size: n, clues }).stuck <= maxStuck);
    if (!solves()) continue;
    // Thin the numbers while the puzzle stays solvable.
    let numbered = walls.length;
    for (const i of walls) {
      if (numbered <= walls.length * level.numbered) break;
      const keep = clues[i];
      clues[i] = BLANK;
      if (solves()) numbered--;
      else clues[i] = keep;
    }
    const p: LightUpPuzzle = { size: n, clues, solution: bulbs, variant: size + difficulty, seed };
    if (countSolutions(p) !== 1 || !validate(p, bulbs)) continue;
    const stuck = target ? solveLogic(p).stuck : 0;
    if (stuck >= target) return p;
    candidates++;
    if (stuck > reached) {
      best = p;
      reached = stuck;
    }
  }
  return best!;
}
