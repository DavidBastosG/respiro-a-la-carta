/**
 * Skyscrapers: fill an N×N grid with buildings of heights 1..N so every row and column holds each height once.
 * A clue on the edge says how many buildings can be seen looking along that row or column from that side (taller
 * buildings hide shorter ones behind them).
 */
import { allDifferent, bit, fixpoint, isSingle, search, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { latinSquare } from '../../core/latin';
import { mulberry32, shuffle } from '../../core/rng';

export interface SkyscrapersPuzzle {
  size: number;
  /** Visible counts per side, 0 = no clue. top/bottom per column, left/right per row. */
  top: number[];
  bottom: number[];
  left: number[];
  right: number[];
  /** Row-major heights 1..N. */
  solution: number[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '4', label: '4×4' },
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '5';

type Shape = Pick<SkyscrapersPuzzle, 'size' | 'top' | 'bottom' | 'left' | 'right'>;

/** How many buildings are visible in `line` (heights, nearest first). */
export const visible = (line: ArrayLike<number>): number => {
  let seen = 0;
  let tallest = 0;
  for (let k = 0; k < line.length; k++) {
    if (line[k] > tallest) {
      tallest = line[k];
      seen++;
    }
  }
  return seen;
};

const permCache = new Map<number, number[][][]>();
/** All permutations of 1..n grouped by how many are visible. */
function permsByVisible(n: number): number[][][] {
  let by = permCache.get(n);
  if (!by) {
    by = Array.from({ length: n + 1 }, () => []);
    const used = new Array<boolean>(n + 1).fill(false);
    const cur: number[] = [];
    const go = () => {
      if (cur.length === n) {
        by![visible(cur)].push(cur.slice());
        return;
      }
      for (let v = 1; v <= n; v++) {
        if (used[v]) continue;
        used[v] = true;
        cur.push(v);
        go();
        cur.pop();
        used[v] = false;
      }
    };
    go();
    permCache.set(n, by);
  }
  return by;
}

/** The cells of every clue's line, nearest cell first, paired with the clue. */
function lines(p: Shape): { cells: number[]; clue: number }[] {
  const n = p.size;
  const out: { cells: number[]; clue: number }[] = [];
  for (let k = 0; k < n; k++) {
    const col = Array.from({ length: n }, (_, r) => r * n + k);
    const row = Array.from({ length: n }, (_, c) => k * n + c);
    out.push({ cells: col, clue: p.top[k] }, { cells: col.slice().reverse(), clue: p.bottom[k] });
    out.push({ cells: row, clue: p.left[k] }, { cells: row.slice().reverse(), clue: p.right[k] });
  }
  return out;
}

/** Each row and column holds each height once: a placed one leaves its line, one with a single place goes there. */
function latin(n: number): Propagator[] {
  const props: Propagator[] = [];
  for (let k = 0; k < n; k++) {
    props.push(allDifferent(Array.from({ length: n }, (_, c) => k * n + c), true));
    props.push(allDifferent(Array.from({ length: n }, (_, r) => r * n + k), true));
  }
  return props;
}

/**
 * Keeps, in the line `cells`, only the heights used by some arrangement in `perms` that fits the line's candidates
 * (none at all if no arrangement fits). Returns the arrangements that fit.
 */
function narrowLine(d: Doms, cells: number[], perms: number[][]): number[][] {
  const fit = perms.filter((perm) => perm.every((v, k) => d[cells[k]] & bit(v)));
  const used = fit.length ? heightsUsed(fit) : cells.map(() => 0);
  cells.forEach((i, k) => (d[i] &= used[k]));
  return fit;
}

/** Per position of a line, the heights that some arrangement in `perms` puts there. */
const heightsUsed = (perms: number[][]): number[] =>
  perms[0].map((_, k) => perms.reduce((m, perm) => m | bit(perm[k]), 0));

const aloneCache = new Map<number, number[][]>();
/** What a clue says about a line nothing else is known of: per clue and position, the heights it allows. */
function clueAlone(n: number): number[][] {
  let alone = aloneCache.get(n);
  if (!alone) aloneCache.set(n, (alone = permsByVisible(n).map((perms) => (perms.length ? heightsUsed(perms) : []))));
  return alone;
}

/** The lines that have a clue, each with the arrangements that show that many buildings. */
function clueLines(p: Shape): { cells: number[]; clue: number; perms: number[][] }[] {
  const by = permsByVisible(p.size);
  return lines(p).flatMap(({ cells, clue }) => (clue ? [{ cells, clue, perms: by[clue] }] : []));
}

function propagators(p: Shape): Propagator[] {
  const clues = clueLines(p).map(({ cells, perms }): Propagator => (d) => narrowLine(d, cells, perms).length > 0);
  return [...latin(p.size), ...clues];
}

const startDoms = (p: Shape): Doms => new Uint32Array(p.size * p.size).fill(((1 << (p.size + 1)) - 1) & ~1);

/** Checks that `grid` (heights) is a complete, valid solution. */
export function validate(p: Shape, grid: number[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  for (let k = 0; k < n; k++) {
    const row = grid.slice(k * n, k * n + n);
    const col = Array.from({ length: n }, (_, r) => grid[r * n + k]);
    for (const line of [row, col]) {
      if (new Set(line).size !== n || line.some((v) => !Number.isInteger(v) || v < 1 || v > n)) return false;
    }
    const check = (clue: number, line: number[]) => !clue || visible(line) === clue;
    if (!check(p.top[k], col) || !check(p.bottom[k], col.slice().reverse())) return false;
    if (!check(p.left[k], row) || !check(p.right[k], row.slice().reverse())) return false;
  }
  return true;
}

/**
 * Human-style solver (no guessing): reads what every clue says about its line on its own, then places heights by
 * the row and column rule for as long as that works. Whenever it doesn't, it goes round the clues again, keeping in
 * each line only the heights of the arrangements that fit both the clue and what the line still allows. `grid` holds
 * the decided heights, 0 where undecided; `rounds` counts those trips round the clues, which is how hard the puzzle
 * is: none means every clue could be read by itself, and each further one builds on what the last one found.
 */
export function solveLogic(p: Shape): { solved: boolean; grid: number[]; rounds: number } {
  const d = startDoms(p);
  const singles = latin(p.size);
  const clues = clueLines(p);
  const alone = clueAlone(p.size);
  for (const { cells, clue } of clues) cells.forEach((i, k) => (d[i] &= alone[clue][k]));
  // Per clue: the arrangements that still fit (candidates only ever go away, so the rest never fit again) and what
  // its line looked like when last checked (a line that hasn't changed since has nothing new to give).
  const fit = clues.map(({ perms }) => perms);
  const seen = clues.map(({ cells }) => cells.map(() => 0));
  /** Applies clue k to its line; whether that removed a candidate. */
  const narrow = (k: number): boolean => {
    const { cells } = clues[k];
    if (cells.every((i, j) => d[i] === seen[k][j])) return false;
    const before = cells.map((i) => d[i]);
    fit[k] = narrowLine(d, cells, fit[k]);
    seen[k] = cells.map((i) => d[i]);
    return seen[k].some((m, j) => m !== before[j]);
  };
  /** Applies every clue once; whether any of them removed a candidate. */
  const goRound = (): boolean => clues.map((_, k) => narrow(k)).some(Boolean);
  let rounds = 0;
  while (fixpoint(d, singles) && !d.every(isSingle) && goRound()) rounds++;
  const grid = Array.from(d, (m) => (isSingle(m) ? 31 - Math.clz32(m) : 0));
  return { solved: grid.every(Boolean) && validate(p, grid), grid, rounds };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v), limit);
}

interface Level {
  /** Share of the clues the puzzle could do without that it gets back. */
  share: number;
  /** Per grid side, the fewest and most rounds `solveLogic` may take. */
  rounds: Record<number, [number, number]>;
}

const ANY: [number, number] = [0, Infinity];

/**
 * What each difficulty (by variant suffix) asks of a puzzle. Easy keeps most of its clues and every one can be read
 * by itself (6×6 grids like that are too rare, so there one more round is allowed). Medium keeps some. Hard keeps
 * none it could do without, and the solver has to go round the clues again and again.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: { share: 0.7, rounds: { 4: [0, 0], 5: [0, 0], 6: [0, 1] } },
  '': { share: 0.3, rounds: { 4: ANY, 5: ANY, 6: ANY } },
  h: { share: 0, rounds: { 4: [2, Infinity], 5: [3, Infinity], 6: [4, Infinity] } },
};
/** Solvable grids to look at before settling for the puzzle closest to the level's rounds. */
const TRIES = 200;

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely: reads every edge clue off a
 * random Latin square, drops the clues the solver can do without and hands back the level's share of them, until
 * the solver takes the number of rounds the level asks for. Deterministic per (variant, seed); the variant is a
 * size followed by a difficulty suffix (see `VARIANTS`).
 */
export function generate(variant: string, seed: number): SkyscrapersPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const { share, rounds } = LEVELS[difficulty];
  const [min, max] = rounds[n];
  const rng = mulberry32(seed);
  let best: SkyscrapersPuzzle | null = null;
  let bestMiss = Infinity;
  for (let tries = 1; ; ) {
    const solution = latinSquare(rng, n);
    const col = (c: number) => Array.from({ length: n }, (_, r) => solution[r * n + c]);
    const row = (r: number) => solution.slice(r * n, r * n + n);
    const p: SkyscrapersPuzzle = {
      size: n,
      top: Array.from({ length: n }, (_, c) => visible(col(c))),
      bottom: Array.from({ length: n }, (_, c) => visible(col(c).reverse())),
      left: Array.from({ length: n }, (_, r) => visible(row(r))),
      right: Array.from({ length: n }, (_, r) => visible(row(r).reverse())),
      solution,
      variant: size + difficulty,
      seed,
    };
    const all = solveLogic(p);
    if (!all.solved) continue;
    const settle = tries++ >= TRIES;
    // Fewer clues never save the solver a round, so a grid that takes too many with all of them is no use.
    if (all.rounds > max && !settle) continue;
    // Drop clues in random order while the puzzle stays solvable.
    const slots = shuffle(
      rng,
      (['top', 'bottom', 'left', 'right'] as const).flatMap((side) => Array.from({ length: n }, (_, k) => [side, k] as const)),
    );
    const removed: (readonly [typeof slots[number][0], number])[] = [];
    const full = { top: p.top.slice(), bottom: p.bottom.slice(), left: p.left.slice(), right: p.right.slice() };
    for (const [side, k] of slots) {
      p[side][k] = 0;
      if (solveLogic(p).solved) removed.push([side, k]);
      else p[side][k] = full[side][k];
    }
    // Minimal clue sets need a lot of lookahead from a person: below Hard, hand a share of the clues back.
    for (const [side, k] of removed.slice(0, Math.round(removed.length * share))) p[side][k] = full[side][k];
    if (countSolutions(p) !== 1) continue;
    const taken = solveLogic(p).rounds;
    const miss = Math.max(min - taken, taken - max, 0);
    if (miss < bestMiss) [best, bestMiss] = [p, miss];
    if (!miss || settle) return best!;
  }
}
