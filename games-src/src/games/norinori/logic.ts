/**
 * Norinori: shade cells so that every outlined region holds exactly two shaded cells, and every shaded cell is part
 * of exactly one domino: it has exactly one shaded orthogonal neighbour (so dominoes never touch side by side).
 */
import { ANY, countBetween, deduce, gridNeighbours, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

export interface NorinoriPuzzle {
  size: number;
  /** Row-major region id per cell; every region is orthogonally connected. */
  regions: number[];
  /** Row-major, true = shaded. */
  solution: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

/** Border nudges a planted layout gets to become solvable: the ones that make it mostly do so early. */
const CLIMB_MOVES = 700;
/** The most dominoes in a ring whose regions each take half of two of them. */
const RING = 4;
/** Border nudges tried to move a solved layout towards its level. */
const RESHAPE_MOVES = 600;
/** Hard should need lookahead at least this many times. */
export const hardLookaheads = (n: number): number => n - 2;
/**
 * Solved layouts after which Medium and Hard return the nearest one seen, so that the search is sure to end. About
 * two in three reach their level, so this is never expected to happen.
 */
const LAST_RESORT = 100;

type Shape = Pick<NorinoriPuzzle, 'size' | 'regions'>;

/** Domino rule: a shaded cell has exactly one shaded neighbour; a cell with two shaded neighbours can't be shaded. */
const dominoRule = (o: number[][]): Propagator => (d) => {
  for (let i = 0; i < o.length; i++) {
    if (d[i] === NO) continue;
    const near = o[i];
    let yes = 0;
    let open = 0;
    let last = -1;
    for (let k = 0; k < near.length; k++) {
      const m = d[near[k]];
      if (m === YES) yes++;
      else if (m === ANY) {
        open++;
        last = near[k];
      }
    }
    if (d[i] === YES) {
      if (yes > 1 || yes + open < 1) return false;
      if (yes === 1) {
        if (open) for (let k = 0; k < near.length; k++) if (d[near[k]] === ANY) d[near[k]] = NO;
      } else if (open === 1) d[last] = YES;
    } else if (yes >= 2 || (yes === 0 && open === 0)) {
      d[i] = NO;
    }
  }
  return true;
};

/** The domino rule depends on the size alone, and the generator asks for it thousands of times. */
const dominoRules = new Map<number, Propagator>();

function propagators(p: Shape): Propagator[] {
  const n = p.size;
  const cells: number[][] = [];
  p.regions.forEach((g, i) => (cells[g] ??= []).push(i));
  const props = cells.map((group) => countBetween(group, 2));
  let domino = dominoRules.get(n);
  if (!domino) dominoRules.set(n, (domino = dominoRule(gridNeighbours(n, n))));
  props.push(domino);
  return props;
}

const startDoms = (p: Shape): Doms => new Uint32Array(p.size * p.size).fill(ANY);

/** Checks that `grid` (true = shaded) is a complete, valid solution. */
export function validate(p: Shape, grid: boolean[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  const per = new Map<number, number>();
  for (let i = 0; i < n * n; i++) if (grid[i]) per.set(p.regions[i], (per.get(p.regions[i]) ?? 0) + 1);
  const regionCount = Math.max(...p.regions) + 1;
  for (let g = 0; g < regionCount; g++) if ((per.get(g) ?? 0) !== 2) return false;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!grid[r * n + c]) continue;
      const nb = [r > 0 && grid[(r - 1) * n + c], r < n - 1 && grid[(r + 1) * n + c], c > 0 && grid[r * n + c - 1], c < n - 1 && grid[r * n + c + 1]];
      if (nb.filter(Boolean).length !== 1) return false;
    }
  }
  return true;
}

/**
 * Human-style solver (no guessing): region counts and the domino rule, plus one-step lookahead whenever those stall
 * (assume a cell is shaded or not and rule it out if that contradicts). `shaded` marks the cells known to be shaded;
 * `lookaheads` and `open` say how much the lookahead had to do.
 */
export function solveLogic(
  p: Shape,
  lookahead = true,
): { solved: boolean; shaded: boolean[]; lookaheads: number; open: number } {
  const d = startDoms(p);
  const { ok, lookaheads, open } = deduce(d, propagators(p), lookahead);
  const shaded = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, shaded), shaded, lookaheads, open };
}

/** The cells of each region, one region after another: region g has `cells[from[g]]` to `cells[from[g + 1] - 1]`. */
interface Layout {
  count: number;
  from: Int32Array;
  cells: Int32Array;
}

function layoutOf(regions: number[]): Layout {
  const size = regions.length;
  let count = 0;
  for (let i = 0; i < size; i++) if (regions[i] >= count) count = regions[i] + 1;
  const from = new Int32Array(count + 2);
  for (let i = 0; i < size; i++) from[regions[i] + 2]++;
  for (let g = 0; g < count; g++) from[g + 2] += from[g + 1];
  const cells = new Int32Array(size);
  for (let i = 0; i < size; i++) cells[from[regions[i] + 1]++] = i;
  return { count, from, cells };
}

/**
 * Runs the plain deductions on `d` until nothing changes; false if they contradict each other. This is what
 * `fixpoint` over `propagators` comes to, written out over flat arrays: the generator asks tens of thousands of times
 * per puzzle, and building the propagators each time was most of its work.
 */
function settle(d: Uint8Array, o: number[][], { count, from, cells }: Layout): boolean {
  const size = d.length;
  for (let changed = true; changed; ) {
    changed = false;
    for (let g = 0; g < count; g++) {
      let yes = 0;
      let open = 0;
      for (let k = from[g]; k < from[g + 1]; k++) {
        if (d[cells[k]] === YES) yes++;
        else if (d[cells[k]] === ANY) open++;
      }
      if (yes > 2 || yes + open < 2) return false;
      if (open === 0 || (yes !== 2 && yes + open !== 2)) continue;
      const to = yes === 2 ? NO : YES;
      for (let k = from[g]; k < from[g + 1]; k++) if (d[cells[k]] === ANY) d[cells[k]] = to;
      changed = true;
    }
    for (let i = 0; i < size; i++) {
      if (d[i] === NO) continue;
      const near = o[i];
      let yes = 0;
      let open = 0;
      let last = -1;
      for (let k = 0; k < near.length; k++) {
        const m = d[near[k]];
        if (m === YES) yes++;
        else if (m === ANY) {
          open++;
          last = near[k];
        }
      }
      if (d[i] === YES) {
        if (yes > 1 || yes + open < 1) return false;
        if (yes === 1 && open > 0) {
          for (let k = 0; k < near.length; k++) if (d[near[k]] === ANY) d[near[k]] = NO;
          changed = true;
        } else if (yes === 0 && open === 1) {
          d[last] = YES;
          changed = true;
        }
      } else if (yes >= 2 || (yes === 0 && open === 0)) {
        d[i] = NO;
        changed = true;
      }
    }
  }
  return true;
}

const countOpen = (d: Uint8Array): number => {
  let left = 0;
  for (let i = 0; i < d.length; i++) if (d[i] === ANY) left++;
  return left;
};

/** How many cells the plain deductions leave undecided (999 if they contradict each other). */
function undecided(o: number[][], regions: number[]): number {
  const d = new Uint8Array(regions.length).fill(ANY);
  return settle(d, o, layoutOf(regions)) ? countOpen(d) : 999;
}

/**
 * What `solveLogic` finds, for the generator: the cells the plain deductions leave undecided (`open`), how often
 * lookahead had to step in (`lookaheads`) and the cells still undecided after it (`left`, 0 = solved, 999 = the
 * deductions contradict each other). Same steps in the same order as `deduce`, over flat arrays.
 */
function quickSolve(o: number[][], regions: number[]): { open: number; lookaheads: number; left: number } {
  const size = regions.length;
  const layout = layoutOf(regions);
  const d = new Uint8Array(size).fill(ANY);
  if (!settle(d, o, layout)) return { open: 0, lookaheads: 0, left: 999 };
  const open = countOpen(d);
  let lookaheads = 0;
  const copy = new Uint8Array(size);
  for (let i = 0, quiet = 0; quiet < size; i = (i + 1) % size, quiet++) {
    for (let v = NO; v <= YES && d[i] === ANY; v++) {
      copy.set(d);
      copy[i] = v;
      if (settle(copy, o, layout)) continue;
      d[i] = ANY - v;
      if (!settle(d, o, layout)) return { open, lookaheads, left: 999 };
      lookaheads++;
      quiet = -1;
    }
  }
  return { open, lookaheads, left: countOpen(d) };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/**
 * `dominoes` random dominoes that never touch, then the regions around them. Where its neighbours allow it, a domino
 * joins a ring of dominoes in which every region takes one half of two neighbouring dominoes and the unshaded cell
 * between them, so those dominoes lie across region borders. Any other domino is its region's shaded pair. The
 * remaining cells then join a region next to them.
 */
function plant(rng: Rng, n: number, o: number[][], dominoes: number): { regions: number[]; shaded: boolean[] } {
  const size = n * n;
  // mate[i]: the other half of the domino at i, or -1.
  let mate: number[];
  for (;;) {
    mate = new Array<number>(size).fill(-1);
    let made = 0;
    for (const i of shuffle(rng, Array.from({ length: size }, (_, k) => k))) {
      if (made >= dominoes) break;
      if (mate[i] >= 0 || o[i].some((j) => mate[j] >= 0)) continue;
      const mates = o[i].filter((j) => mate[j] < 0 && o[j].every((k) => k === i || mate[k] < 0));
      if (mates.length === 0) continue;
      const j = mates[randInt(rng, mates.length)];
      mate[i] = j;
      mate[j] = i;
      made++;
    }
    if (made === dominoes) break;
  }
  const regions = new Array<number>(size).fill(-1);
  let count = 0;
  // Gives `half` a region with half of another domino, and so on round a ring of dominoes that closes at `goal`.
  const ring = (half: number, goal: number, length: number): boolean => {
    const options: [number, number][] = [];
    for (const between of o[half]) {
      if (mate[between] >= 0 || regions[between] >= 0) continue;
      for (const other of o[between]) {
        if (other === half || mate[other] < 0 || regions[other] >= 0) continue;
        if (other === goal || length < RING) options.push([between, other]);
      }
    }
    for (const [between, other] of shuffle(rng, options)) {
      regions[half] = regions[between] = regions[other] = count++;
      if (other === goal || ring(mate[other], goal, length + 1)) return true;
      regions[half] = regions[between] = regions[other] = -1;
      count--;
    }
    return false;
  };
  for (const i of shuffle(rng, Array.from({ length: size }, (_, k) => k))) {
    if (mate[i] < 0 || regions[i] >= 0) continue;
    if (!ring(i, mate[i], 1)) regions[i] = regions[mate[i]] = count++;
  }
  let free = regions.filter((g) => g < 0).length;
  while (free > 0) {
    const i = randInt(rng, size);
    if (regions[i] >= 0) continue;
    const near = o[i].filter((j) => regions[j] >= 0);
    if (near.length === 0) continue;
    regions[i] = regions[near[randInt(rng, near.length)]];
    free--;
  }
  return { regions, shaded: mate.map((j) => j >= 0) };
}

/** Whether the cells of region `g` stay connected without `skip`. */
function connectedWithout(o: number[][], regions: number[], g: number, skip: number): boolean {
  let total = 0;
  let first = -1;
  for (let i = 0; i < regions.length; i++) {
    if (regions[i] !== g || i === skip) continue;
    total++;
    if (first < 0) first = i;
  }
  if (total === 0) return false;
  const seen = new Uint8Array(regions.length);
  const stack = [first];
  seen[first] = 1;
  let reached = 1;
  while (stack.length > 0) {
    for (const j of o[stack.pop()!]) {
      if (j === skip || regions[j] !== g || seen[j]) continue;
      seen[j] = 1;
      reached++;
      stack.push(j);
    }
  }
  return reached === total;
}

/** How many regions have just two cells: dominoes given away for free. */
export function twoCellRegions(regions: number[]): number {
  const sizes = new Map<number, number>();
  for (const g of regions) sizes.set(g, (sizes.get(g) ?? 0) + 1);
  return [...sizes.values()].filter((size) => size === 2).length;
}

/** A copy of `regions` with a random unshaded border cell handed to a neighbouring region, or null if it can't move. */
function nudge(rng: Rng, o: number[][], regions: number[], shaded: boolean[]): number[] | null {
  const i = randInt(rng, regions.length);
  if (shaded[i]) return null;
  const g = regions[i];
  const targets = [...new Set(o[i].map((j) => regions[j]).filter((x) => x !== g))];
  if (targets.length === 0 || !connectedWithout(o, regions, g, i)) return null;
  const next = regions.slice();
  next[i] = targets[randInt(rng, targets.length)];
  return next;
}

/**
 * Nudges the borders of a solved layout towards its level, keeping a change when the layout still suits the level
 * and does so at least as well. Easy allows no lookahead and collects two-cell regions. Medium stops at the first
 * layout that needs lookahead, and never takes one that needs it more than `most` times. Hard wants lookahead as
 * often as possible, then few two-cell regions, then little for the plain deductions to decide.
 */
function reshape(rng: Rng, o: number[][], start: number[], shaded: boolean[], difficulty: Difficulty, most: number): number[] {
  const fit = (regions: number[]): number => {
    if (difficulty === 'e') return undecided(o, regions) === 0 ? twoCellRegions(regions) : -Infinity;
    const res = quickSolve(o, regions);
    if (res.left !== 0 || res.lookaheads > most) return -Infinity;
    return difficulty === 'h' ? res.lookaheads * 1000 - twoCellRegions(regions) * 50 + res.open : res.lookaheads;
  };
  let regions = start;
  let cur = fit(regions);
  for (let move = 0; move < RESHAPE_MOVES && (difficulty !== '' || cur < 1); move++) {
    const next = nudge(rng, o, regions, shaded);
    if (!next) continue;
    const f = fit(next);
    if (f >= cur) [regions, cur] = [next, f];
  }
  return regions;
}

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * A planted layout has its borders nudged until the solver finishes it, then nudged further towards the level (see
 * `reshape`): Easy needs no lookahead, Medium needs it at least once and fewer than `hardLookaheads` times, Hard at
 * least that often.
 */
export function generate(variant: string, seed: number): NorinoriPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  const o = gridNeighbours(n, n);
  const target = hardLookaheads(n);
  // Lookaheads the level asks for, and the most it accepts.
  const [least, most] = difficulty === 'e' ? [0, 0] : difficulty === 'h' ? [target, Infinity] : [1, target - 1];
  // One domino for every five cells or so, and on 6×6 one more in half of the puzzles. A 5×5 with a sixth domino has
  // only a handful of possible answers, so it never gets one.
  const dominoes = Math.round((n * n) / 5.2) + (n > 5 && rng() < 0.5 ? 1 : 0);
  let nearest: { p: NorinoriPuzzle; lookaheads: number } | null = null;
  for (let layouts = 0; ; ) {
    const planted = plant(rng, n, o, dominoes);
    let regions = planted.regions;
    // How many cells the plain deductions leave undecided (0 = solved); the planted solution always stays valid.
    let cur = undecided(o, regions);
    let done = false;
    let tried = 99;
    for (let iter = 0; iter < CLIMB_MOVES && !done; iter++) {
      if (cur <= 8 && cur < tried) {
        // Close enough: let lookahead try to finish the grid (once per improvement); Easy does without it.
        tried = cur;
        const res = difficulty === 'e' ? null : quickSolve(o, regions);
        if (res ? res.left === 0 && res.lookaheads <= most : cur === 0) {
          done = true;
          break;
        }
      }
      const next = nudge(rng, o, regions, planted.shaded);
      if (!next) continue;
      const s2 = undecided(o, next);
      if (s2 <= cur) {
        regions = next;
        cur = s2;
      }
    }
    if (!done) continue;
    regions = reshape(rng, o, regions, planted.shaded, difficulty, most);
    const p: NorinoriPuzzle = { size: n, regions, solution: [], variant: size + difficulty, seed };
    const res = solveLogic(p);
    if (!res.solved || res.lookaheads > most || countSolutions(p) !== 1) continue;
    const puzzle = { ...p, solution: res.shaded };
    if (res.lookaheads >= least) return puzzle;
    if (!nearest || res.lookaheads > nearest.lookaheads) nearest = { p: puzzle, lookaheads: res.lookaheads };
    if (++layouts >= LAST_RESORT) return nearest.p;
  }
}
