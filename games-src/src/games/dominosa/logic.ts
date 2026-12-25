/**
 * Dominosa: a rectangle of numbers 0..N is the surface of a full double-N domino set laid out flat. Cut it into
 * dominoes so every pair of numbers (0-0, 0-1, … N-N) appears exactly once.
 */
import { ANY, countBetween, deduce, fixpoint, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

export interface DominosaPuzzle {
  /** Largest number N: the grid has N+1 rows and N+2 columns. */
  max: number;
  rows: number;
  cols: number;
  /** Row-major numbers 0..max. */
  numbers: number[];
  /** Possible dominoes: pairs of adjacent cells, horizontal ones first (`r * (cols - 1) + c`), then vertical. */
  edges: [number, number][];
  /** Per edge: true = a domino lies there. */
  solution: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '3', label: 'Double 3' },
  { id: '4', label: 'Double 4' },
  { id: '5', label: 'Double 5' },
  { id: '6', label: 'Double 6' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '5';

/** Hard needs lookahead at least this many times; Medium at least once, and fewer times than this. */
export const hardLookaheads = (max: number): number => Math.max(2, max - 2);
/** Swaps tried to give an Easy board more openings. */
const EASY_SWAPS = 600;
/** Swaps tried to give a Medium board its sticking point, before dealing again. */
const MEDIUM_SWAPS = 200;

/** All pairs of neighbouring cells of a rows × cols grid: horizontal first, then vertical. */
export function edgesFor(rows: number, cols: number): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) out.push([r * cols + c, r * cols + c + 1]);
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) out.push([r * cols + c, (r + 1) * cols + c]);
  return out;
}

type Shape = Pick<DominosaPuzzle, 'max' | 'rows' | 'cols' | 'numbers' | 'edges'>;

const pairKey = (max: number, a: number, b: number) => Math.min(a, b) * (max + 1) + Math.max(a, b);

function propagators(p: Shape): Propagator[] {
  const props: Propagator[] = [];
  const byCell: number[][] = Array.from({ length: p.numbers.length }, () => []);
  const byPair = new Map<number, number[]>();
  p.edges.forEach(([a, b], e) => {
    byCell[a].push(e);
    byCell[b].push(e);
    const key = pairKey(p.max, p.numbers[a], p.numbers[b]);
    if (!byPair.has(key)) byPair.set(key, []);
    byPair.get(key)!.push(e);
  });
  // Every cell is in exactly one domino; every number pair is used exactly once.
  for (const es of byCell) props.push(countBetween(es, 1));
  for (const es of byPair.values()) props.push(countBetween(es, 1));
  return props;
}

const startDoms = (p: Shape): Doms => new Uint32Array(p.edges.length).fill(ANY);

/** Checks that `layout` (per edge) is a complete, valid solution. */
export function validate(p: Shape, layout: boolean[]): boolean {
  if (layout.length !== p.edges.length) return false;
  const covered = new Array<number>(p.numbers.length).fill(0);
  const pairs = new Set<number>();
  for (let e = 0; e < layout.length; e++) {
    if (!layout[e]) continue;
    const [a, b] = p.edges[e];
    covered[a]++;
    covered[b]++;
    const key = pairKey(p.max, p.numbers[a], p.numbers[b]);
    if (pairs.has(key)) return false;
    pairs.add(key);
  }
  return covered.every((c) => c === 1);
}

/** The openings: how many number pairs touch in a single place on the untouched board, so can be placed at once. */
export function openings(p: Shape): number {
  const places = new Map<number, number>();
  for (const [a, b] of p.edges) {
    const key = pairKey(p.max, p.numbers[a], p.numbers[b]);
    places.set(key, (places.get(key) ?? 0) + 1);
  }
  return [...places.values()].filter((count) => count === 1).length;
}

/**
 * Human-style solver (no guessing): one domino per cell, one per number pair, plus one-step lookahead whenever those
 * stall. `layout` marks the dominoes known to be placed; `lookaheads` and `open` say how much the lookahead had to do.
 */
export function solveLogic(
  p: Shape,
  lookahead = true,
): { solved: boolean; layout: boolean[]; lookaheads: number; open: number } {
  const d = startDoms(p);
  const { ok, lookaheads, open } = deduce(d, propagators(p), lookahead);
  const layout = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, layout), layout, lookaheads, open };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** Random tiling of the grid by dominoes (as pairs of cells), by randomised backtracking. */
function randomTiling(rng: Rng, rows: number, cols: number): [number, number][] {
  const used = new Array<boolean>(rows * cols).fill(false);
  const tiles: [number, number][] = [];
  const fill = (from: number): boolean => {
    let i = from;
    while (i < rows * cols && used[i]) i++;
    if (i === rows * cols) return true;
    const options: number[] = [];
    if (i % cols < cols - 1 && !used[i + 1]) options.push(i + 1);
    if (i + cols < rows * cols) options.push(i + cols);
    for (const j of shuffle(rng, options)) {
      used[i] = used[j] = true;
      tiles.push([i, j]);
      if (fill(i + 1)) return true;
      tiles.pop();
      used[i] = used[j] = false;
    }
    return false;
  };
  fill(0);
  return tiles;
}

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Easy and Medium re-deal the numbers until the plain deductions solve the board. Easy carries on until it has many
 * openings. Medium carries on until they no longer do: they settle at least half of the places and then stall, and
 * lookahead is needed at least once to finish, but fewer than `hardLookaheads` times. Hard deals again and again
 * until a board needs lookahead `hardLookaheads` times or more (one deal in a few hundred).
 */
export function generate(variant: string, seed: number): DominosaPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const max = Number(size);
  const [rows, cols] = [max + 1, max + 2];
  const rng = mulberry32(seed);
  const edges = edgesFor(rows, cols);
  const edgeOf = new Map(edges.map(([a, b], e) => [`${a}:${b}`, e]));
  const pairs: [number, number][] = [];
  for (let a = 0; a <= max; a++) for (let b = a; b <= max; b++) pairs.push([a, b]);
  for (;;) {
    const tiles = randomTiling(rng, rows, cols);
    const labels = shuffle(rng, pairs.slice());
    const numbers = new Array<number>(rows * cols).fill(0);
    const solution = new Array<boolean>(edges.length).fill(false);
    tiles.forEach(([a, b], k) => {
      const flip = rng() < 0.5;
      numbers[a] = labels[k][flip ? 1 : 0];
      numbers[b] = labels[k][flip ? 0 : 1];
      solution[edgeOf.get(`${a}:${b}`)!] = true;
    });
    const p: DominosaPuzzle = { max, rows, cols, numbers, edges, solution, variant: size + difficulty, seed };
    if (difficulty === 'h') {
      const { solved, lookaheads } = solveLogic(p);
      if (solved && lookaheads >= hardLookaheads(max) && countSolutions(p) === 1) return p;
      continue;
    }
    /** Swaps two dominoes' numbers, or turns one round; returns the numbers as they were. */
    const redeal = (): number[] => {
      const [x, y] = [randInt(rng, tiles.length), randInt(rng, tiles.length)];
      const saved = numbers.slice();
      if (x !== y && rng() < 0.7) {
        const [[a1, b1], [a2, b2]] = [tiles[x], tiles[y]];
        [numbers[a1], numbers[b1], numbers[a2], numbers[b2]] = [saved[a2], saved[b2], saved[a1], saved[b1]];
      } else {
        const [a, b] = tiles[x];
        [numbers[a], numbers[b]] = [saved[b], saved[a]];
      }
      return saved;
    };
    const undecided = (): number => {
      const d = startDoms(p);
      return fixpoint(d, propagators(p)) ? d.filter((m) => m === ANY).length : 999;
    };
    // Re-deal the numbers over the same tiling until the deductions solve it.
    let score = undecided();
    for (let iter = 0; iter < 600 && score > 0; iter++) {
      const saved = redeal();
      const s = undecided();
      if (s <= score) score = s;
      else numbers.splice(0, numbers.length, ...saved);
    }
    if (!solveLogic(p, false).solved || countSolutions(p) !== 1) continue;
    if (difficulty === 'e') {
      // Keep re-dealing, now towards more openings, without losing what the plain deductions can do.
      let most = openings(p);
      for (let iter = 0; iter < EASY_SWAPS; iter++) {
        const saved = redeal();
        const count = openings(p);
        if (count >= most && solveLogic(p, false).solved) most = count;
        else numbers.splice(0, numbers.length, ...saved);
      }
      return p;
    }
    // Medium: keep re-dealing from one solvable board to the next, until a swap leaves the plain deductions stuck
    // partway (not at the start, as on Hard) on a board that lookahead still solves, in fewer goes than Hard asks.
    for (let iter = 0; iter < MEDIUM_SWAPS; iter++) {
      const saved = redeal();
      const left = undecided();
      if (left === 0) continue;
      if (left <= edges.length / 2) {
        const { solved, lookaheads } = solveLogic(p);
        if (solved && lookaheads < hardLookaheads(max) && countSolutions(p) === 1) return p;
      }
      numbers.splice(0, numbers.length, ...saved);
    }
  }
}
