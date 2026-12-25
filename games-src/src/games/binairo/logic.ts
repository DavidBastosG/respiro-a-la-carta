import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, shuffle } from '../../core/rng';

/** Cell values. Givens and grids use -1 for an empty cell. */
export const EMPTY = -1;

export interface BinairoPuzzle {
  size: number;
  /** Row-major, EMPTY or 0/1. */
  givens: number[];
  /** Row-major 0/1. */
  solution: number[];
  variant: string;
  seed: number;
}

export const SIZES = [
  { id: '6', label: '6×6' },
  { id: '8', label: '8×8' },
  { id: '10', label: '10×10' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

const patternCache = new Map<number, number[]>();

/**
 * Every valid line of length n as a bitmask (bit i = value of cell i): equal
 * numbers of 0s and 1s and never three equal values in a row.
 */
export function linePatterns(n: number): number[] {
  let out = patternCache.get(n);
  if (out) return out;
  out = [];
  for (let p = 0; p < 1 << n; p++) {
    let ones = 0;
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const b = (p >> i) & 1;
      ones += b;
      if (i >= 2 && b === ((p >> (i - 1)) & 1) && b === ((p >> (i - 2)) & 1)) ok = false;
    }
    if (ok && ones * 2 === n) out.push(p);
  }
  patternCache.set(n, out);
  return out;
}

/** Lines 0..n-1 are rows, n..2n-1 are columns. */
const lineIndex = (n: number, line: number, k: number) => (line < n ? line * n + k : k * n + (line - n));

/**
 * Line-by-line deduction: for every row and column, keep the valid patterns
 * that agree with the known cells and differ from every completed line in the
 * same direction, then fix the cells on which all of them agree. Mutates
 * `grid`; returns false on a contradiction.
 */
function propagate(n: number, grid: Int8Array): boolean {
  const patterns = linePatterns(n);
  const lines = 2 * n;
  const full = (1 << n) - 1;
  const known = new Int32Array(lines);
  const vals = new Int32Array(lines);
  const readLine = (l: number) => {
    let k = 0;
    let v = 0;
    for (let i = 0; i < n; i++) {
      const x = grid[lineIndex(n, l, i)];
      if (x !== EMPTY) {
        k |= 1 << i;
        if (x === 1) v |= 1 << i;
      }
    }
    known[l] = k;
    vals[l] = v;
  };
  for (let l = 0; l < lines; l++) readLine(l);

  for (let changed = true; changed; ) {
    changed = false;
    for (let l = 0; l < lines; l++) {
      if (known[l] === full) continue;
      const base = l < n ? 0 : n;
      let and = full;
      let or = 0;
      let count = 0;
      for (const p of patterns) {
        if ((p & known[l]) !== vals[l]) continue;
        let dup = false;
        for (let o = base; o < base + n && !dup; o++) dup = known[o] === full && vals[o] === p;
        if (dup) continue;
        and &= p;
        or |= p;
        count++;
      }
      if (count === 0) return false;
      // Cells that are 1 in every candidate, or 0 in every candidate.
      const fixed = (and | ~or) & full & ~known[l];
      if (!fixed) continue;
      changed = true;
      for (let i = 0; i < n; i++) {
        if (!((fixed >> i) & 1)) continue;
        grid[lineIndex(n, l, i)] = (and >> i) & 1;
        readLine(l < n ? n + i : i);
      }
      readLine(l);
    }
  }
  return true;
}

/** Technique levels reported by `solveLogic`, simplest first. */
export const TRIPLES = 0;
export const BALANCE = 1;
export const COMBINED = 2;
export const UNIQUE = 3;

/** No three in a row: fills the third cell of every window of three that holds two equal values. */
function triples(n: number, grid: Int8Array): boolean {
  let progress = false;
  for (let changed = true; changed; ) {
    changed = false;
    for (let l = 0; l < 2 * n; l++) {
      for (let k = 0; k + 2 < n; k++) {
        const [i, j, m] = [lineIndex(n, l, k), lineIndex(n, l, k + 1), lineIndex(n, l, k + 2)];
        const [a, b, c] = [grid[i], grid[j], grid[m]];
        if (a === EMPTY && b !== EMPTY && b === c) grid[i] = 1 - b;
        else if (b === EMPTY && a !== EMPTY && a === c) grid[j] = 1 - a;
        else if (c === EMPTY && a !== EMPTY && a === b) grid[m] = 1 - a;
        else continue;
        changed = progress = true;
      }
    }
  }
  return progress;
}

/** Balance: completes the first line that already holds half its cells of one value. */
function balance(n: number, grid: Int8Array): boolean {
  for (let l = 0; l < 2 * n; l++) {
    const count = [0, 0];
    let open = 0;
    for (let k = 0; k < n; k++) {
      const v = grid[lineIndex(n, l, k)];
      if (v === EMPTY) open++;
      else count[v]++;
    }
    const v = count.findIndex((c) => c * 2 === n);
    if (!open || v < 0) continue;
    for (let k = 0; k < n; k++) if (grid[lineIndex(n, l, k)] === EMPTY) grid[lineIndex(n, l, k)] = 1 - v;
    return true;
  }
  return false;
}

/**
 * Fixes the cells on which every way to complete a line agrees, on the first line where that settles something.
 * With `unique`, completions that copy a finished line of the same direction don't count.
 */
function lineCompletions(n: number, grid: Int8Array, unique: boolean): boolean {
  const patterns = linePatterns(n);
  const full = (1 << n) - 1;
  const known = new Int32Array(2 * n);
  const vals = new Int32Array(2 * n);
  for (let l = 0; l < 2 * n; l++) {
    for (let k = 0; k < n; k++) {
      const x = grid[lineIndex(n, l, k)];
      if (x !== EMPTY) known[l] |= 1 << k;
      if (x === 1) vals[l] |= 1 << k;
    }
  }
  for (let l = 0; l < 2 * n; l++) {
    if (known[l] === full) continue;
    const base = l < n ? 0 : n;
    let and = full;
    let or = 0;
    for (const p of patterns) {
      if ((p & known[l]) !== vals[l]) continue;
      let dup = false;
      for (let o = base; unique && o < base + n && !dup; o++) dup = known[o] === full && vals[o] === p;
      if (dup) continue;
      and &= p;
      or |= p;
    }
    const fixed = (and | ~or) & full & ~known[l];
    if (!fixed) continue;
    for (let k = 0; k < n; k++) if ((fixed >> k) & 1) grid[lineIndex(n, l, k)] = (and >> k) & 1;
    return true;
  }
  return false;
}

/** The techniques by level: each applies itself once and reports whether that settled anything. */
const TECHNIQUES: ((n: number, grid: Int8Array) => boolean)[] = [
  triples,
  balance,
  (n, grid) => lineCompletions(n, grid, false),
  (n, grid) => lineCompletions(n, grid, true),
];

/**
 * Solves by line logic only (no guessing), simplest technique first: no three in a row (TRIPLES), half a line is
 * one value (BALANCE), the ways left to complete a line under both rules (COMBINED), and the same without copying
 * a finished line (UNIQUE). `maxLevel` restricts the techniques allowed; `steps[level]` counts how many times
 * that technique was needed because nothing simpler applied, and `level` is the hardest one used.
 */
export function solveLogic(
  puzzle: Pick<BinairoPuzzle, 'size' | 'givens'>,
  maxLevel = UNIQUE,
): { solved: boolean; grid: number[]; level: number; steps: number[] } {
  const n = puzzle.size;
  const grid = Int8Array.from(puzzle.givens);
  const steps = [0, 0, 0, 0];
  let level = TRIPLES;
  for (;;) {
    const used = TECHNIQUES.findIndex((technique, l) => l <= maxLevel && technique(n, grid));
    if (used < 0) break;
    steps[used]++;
    level = Math.max(level, used);
  }
  const out = [...grid];
  return { solved: !out.includes(EMPTY) && validate(puzzle, out), grid: out, level, steps };
}

/** Counts solutions (up to `limit`) with line propagation plus backtracking. */
export function countSolutions(puzzle: Pick<BinairoPuzzle, 'size' | 'givens'>, limit = 2): number {
  const n = puzzle.size;
  let count = 0;
  const search = (grid: Int8Array) => {
    if (count >= limit || !propagate(n, grid)) return;
    const i = grid.indexOf(EMPTY);
    if (i < 0) {
      if (validate(puzzle, [...grid])) count++;
      return;
    }
    for (const v of [0, 1]) {
      const next = grid.slice();
      next[i] = v;
      search(next);
      if (count >= limit) return;
    }
  };
  search(Int8Array.from(puzzle.givens));
  return count;
}

/** Whether a complete grid follows all the rules and matches the givens. */
export function validate(puzzle: Pick<BinairoPuzzle, 'size' | 'givens'>, grid: number[]): boolean {
  const n = puzzle.size;
  if (grid.length !== n * n || grid.some((v) => v !== 0 && v !== 1)) return false;
  if (puzzle.givens.some((g, i) => g !== EMPTY && g !== grid[i])) return false;
  const rows: string[] = [];
  const cols: string[] = [];
  for (let a = 0; a < n; a++) {
    const row: number[] = [];
    const col: number[] = [];
    for (let b = 0; b < n; b++) {
      row.push(grid[a * n + b]);
      col.push(grid[b * n + a]);
    }
    for (const line of [row, col]) {
      if (line.filter((v) => v === 1).length * 2 !== n) return false;
      if (/000|111/.test(line.join(''))) return false;
    }
    rows.push(row.join(''));
    cols.push(col.join(''));
  }
  return new Set(rows).size === n && new Set(cols).size === n;
}

/**
 * Cells that visibly break a rule while playing: three of a digit in a row, more than half of a line
 * holding one digit, and complete lines that copy another complete line in the same direction.
 */
export function clashes(n: number, cells: number[]): Set<number> {
  const bad = new Set<number>();
  const lines: number[][] = [];
  for (let a = 0; a < n; a++) {
    lines.push(Array.from({ length: n }, (_, b) => a * n + b));
  }
  for (let a = 0; a < n; a++) {
    lines.push(Array.from({ length: n }, (_, b) => b * n + a));
  }
  for (const line of lines) {
    for (let b = 0; b + 2 < n; b++) {
      const v = cells[line[b]];
      if (v !== EMPTY && cells[line[b + 1]] === v && cells[line[b + 2]] === v) {
        for (let k = b; k < b + 3; k++) bad.add(line[k]);
      }
    }
    for (const d of [0, 1]) {
      const own = line.filter((i) => cells[i] === d);
      if (own.length * 2 > n) for (const i of own) bad.add(i);
    }
  }
  for (const group of [lines.slice(0, n), lines.slice(n)]) {
    const seen = new Map<string, number[]>();
    for (const line of group) {
      if (line.some((i) => cells[i] === EMPTY)) continue;
      const key = line.map((i) => cells[i]).join('');
      const twin = seen.get(key);
      if (twin) for (const i of [...twin, ...line]) bad.add(i);
      else seen.set(key, line);
    }
  }
  return bad;
}

/** A random complete grid, built row by row from valid line patterns. */
function randomSolution(n: number, rng: () => number): number[] {
  const patterns = linePatterns(n);
  const rows: number[] = [];
  const columnsOk = () => {
    const depth = rows.length;
    for (let c = 0; c < n; c++) {
      let ones = 0;
      for (const row of rows) ones += (row >> c) & 1;
      if (ones * 2 > n || (depth - ones) * 2 > n) return false;
      if (depth >= 3) {
        const a = (rows[depth - 1] >> c) & 1;
        if (a === ((rows[depth - 2] >> c) & 1) && a === ((rows[depth - 3] >> c) & 1)) return false;
      }
    }
    return true;
  };
  const columnsUnique = () => {
    const seen = new Set<number>();
    for (let c = 0; c < n; c++) {
      let v = 0;
      for (let r = 0; r < n; r++) v |= ((rows[r] >> c) & 1) << r;
      seen.add(v);
    }
    return seen.size === n;
  };
  const fill = (): boolean => {
    if (rows.length === n) return columnsUnique();
    for (const p of shuffle(rng, [...patterns])) {
      if (rows.includes(p)) continue;
      rows.push(p);
      if (columnsOk() && fill()) return true;
      rows.pop();
    }
    return false;
  };
  fill();
  return rows.flatMap((p) => Array.from({ length: n }, (_, c) => (p >> c) & 1));
}

/** How often a solve fell back on COMBINED or UNIQUE, from the `steps` of `solveLogic`. */
export const stuck = (steps: number[]): number => steps[COMBINED] + steps[UNIQUE];

/** Times a Hard puzzle of each size must get stuck: about twice what a typical Medium one does. */
export const HARD_STUCK: Record<number, number> = { 6: 6, 8: 9, 10: 12 };
/** Grids tried for a Hard puzzle before settling for the one that got stuck most. */
const HARD_ATTEMPTS = 40;

interface Level {
  /** Share of the board to stop removing givens at: sparser puzzles get grindy. */
  givens: number;
  /** Hardest technique the puzzle may need. */
  maxLevel: number;
  /** How often the solve must get stuck (see `stuck`). */
  minStuck: (n: number) => number;
}

/**
 * What each difficulty (by variant suffix) asks of a puzzle. Easy keeps more givens and never needs more than
 * no-three-in-a-row and balance; Medium may need any technique; Hard keeps fewer givens and needs the harder
 * techniques `HARD_STUCK` times.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: { givens: 0.4, maxLevel: BALANCE, minStuck: () => 0 },
  '': { givens: 0.3, maxLevel: UNIQUE, minStuck: () => 0 },
  h: { givens: 0.24, maxLevel: UNIQUE, minStuck: (n) => HARD_STUCK[n] },
};

/**
 * Generates a puzzle with a unique solution reachable by line logic. Starting
 * from a full random grid, givens are removed in random order as long as the
 * logic solver (with the techniques of the difficulty) still solves it, down to
 * the difficulty's share of the cells. The variant is a size followed by a
 * difficulty suffix (see `VARIANTS`).
 */
export function generate(variant: string, seed: number): BinairoPuzzle {
  const { size: id, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const size = Number(id);
  const level = LEVELS[difficulty];
  const target = level.minStuck(size);
  const rng = mulberry32(seed);
  const solves = (givens: number[]): boolean => {
    if (level.maxLevel < UNIQUE) return solveLogic({ size, givens }, level.maxLevel).solved;
    // Every technique allowed: plain propagation gets as far and is quicker.
    const grid = Int8Array.from(givens);
    return propagate(size, grid) && !grid.includes(EMPTY);
  };
  let best: BinairoPuzzle | undefined;
  let reached = -1;
  for (let attempt = 0; attempt < HARD_ATTEMPTS && reached < target; attempt++) {
    const solution = randomSolution(size, rng);
    const givens = [...solution];
    let left = givens.length;
    const floor = Math.round(givens.length * level.givens);
    for (const i of shuffle(rng, [...givens.keys()])) {
      if (left <= floor) break;
      givens[i] = EMPTY;
      left--;
      if (!solves(givens)) {
        givens[i] = solution[i];
        left++;
      }
    }
    const got = target ? stuck(solveLogic({ size, givens }).steps) : 0;
    if (got > reached) {
      best = { size, givens, solution, variant: id + difficulty, seed };
      reached = got;
    }
  }
  return best!;
}
