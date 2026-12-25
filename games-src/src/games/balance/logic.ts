/**
 * Balance: fill the grid with two shapes. Every row and column holds as many of one as of the other and never three
 * equal in a row, and a sign between two cells says whether they hold the same shape (=) or different ones (×).
 */
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, shuffle, type Rng } from '../../core/rng';
import { linePatterns } from '../binairo/logic';
import { edgeCells, edgeCount, hEdge, vEdge } from '../masyu/logic';

/** Cell values are 0 and 1; givens and grids use -1 for an empty cell. */
export const EMPTY = -1;
/** Signs on the edge between two cells. */
export const NONE = 0;
export const SAME = 1;
export const DIFF = 2;

export interface BalancePuzzle {
  size: number;
  /** Row-major, EMPTY or 0/1. */
  givens: number[];
  /** Per edge (horizontal first, see masyu `edgeCount`): NONE, SAME or DIFF. */
  signs: number[];
  /** Row-major 0/1. */
  solution: number[];
  variant: string;
  seed: number;
}

export const SIZES = [
  { id: '6', label: '6×6' },
  { id: '8', label: '8×8' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

type Shape = Pick<BalancePuzzle, 'size' | 'givens' | 'signs'>;

/** Lines 0..n-1 are rows, n..2n-1 are columns: the cell at position k of a line, and the edge after it. */
const lineCell = (n: number, line: number, k: number) => (line < n ? line * n + k : k * n + (line - n));
const lineEdge = (n: number, line: number, k: number) => (line < n ? hEdge(n, line, k) : vEdge(n, k, line - n));

/** Per line, the ways to fill it (bit k = value of its cell k) that are balanced, have no three in a row and obey its signs. */
function patternsOf(p: Pick<Shape, 'size' | 'signs'>): number[][] {
  const n = p.size;
  return Array.from({ length: 2 * n }, (_, l) =>
    linePatterns(n).filter((bits) => {
      for (let k = 0; k + 1 < n; k++) {
        const sign = p.signs[lineEdge(n, l, k)];
        if (sign !== NONE && (((bits >> k) ^ (bits >> (k + 1))) & 1) !== (sign === DIFF ? 1 : 0)) return false;
      }
      return true;
    }),
  );
}

/** Technique levels reported by `solveLogic`, simplest first. */
export const SIGNS = 0;
export const TRIPLES = 1;
export const COUNT = 2;
export const LINES = 3;

/** Signs: fills the other side of every sign that has one side known. */
function signs(p: Shape, grid: Int8Array): boolean {
  let progress = false;
  for (let changed = true; changed; ) {
    changed = false;
    p.signs.forEach((sign, e) => {
      if (sign === NONE) return;
      const [a, b] = edgeCells(p.size, e);
      if ((grid[a] === EMPTY) === (grid[b] === EMPTY)) return;
      const [known, open] = grid[a] === EMPTY ? [b, a] : [a, b];
      grid[open] = sign === SAME ? grid[known] : 1 - grid[known];
      changed = progress = true;
    });
  }
  return progress;
}

/** No three in a row: fills the third cell of every window of three that holds two equal values. */
function triples(p: Shape, grid: Int8Array): boolean {
  const n = p.size;
  let progress = false;
  for (let changed = true; changed; ) {
    changed = false;
    for (let l = 0; l < 2 * n; l++) {
      for (let k = 0; k + 2 < n; k++) {
        const [i, j, m] = [lineCell(n, l, k), lineCell(n, l, k + 1), lineCell(n, l, k + 2)];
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

/** Count: completes the first line that already holds half its cells of one value. */
function counts(p: Shape, grid: Int8Array): boolean {
  const n = p.size;
  for (let l = 0; l < 2 * n; l++) {
    const count = [0, 0];
    let open = 0;
    for (let k = 0; k < n; k++) {
      const v = grid[lineCell(n, l, k)];
      if (v === EMPTY) open++;
      else count[v]++;
    }
    const v = count.findIndex((c) => c * 2 === n);
    if (!open || v < 0) continue;
    for (let k = 0; k < n; k++) if (grid[lineCell(n, l, k)] === EMPTY) grid[lineCell(n, l, k)] = 1 - v;
    return true;
  }
  return false;
}

/**
 * Fixes the cells on which every way left to fill a line agrees: on the first line where that settles something, or
 * (with `all`) on every line, again and again until nothing changes. Returns null on a line with no way left.
 */
function lines(p: Shape, patterns: number[][], grid: Int8Array, all: boolean): boolean | null {
  const n = p.size;
  const full = (1 << n) - 1;
  let progress = false;
  for (let changed = true; changed; ) {
    changed = false;
    for (let l = 0; l < 2 * n; l++) {
      let known = 0;
      let vals = 0;
      for (let k = 0; k < n; k++) {
        const x = grid[lineCell(n, l, k)];
        if (x !== EMPTY) known |= 1 << k;
        if (x === 1) vals |= 1 << k;
      }
      let and = full;
      let or = 0;
      let ways = 0;
      for (const bits of patterns[l]) {
        if ((bits & known) !== vals) continue;
        and &= bits;
        or |= bits;
        ways++;
      }
      if (ways === 0) return null;
      const fixed = (and | ~or) & full & ~known;
      if (!fixed) continue;
      for (let k = 0; k < n; k++) if ((fixed >> k) & 1) grid[lineCell(n, l, k)] = (and >> k) & 1;
      if (!all) return true;
      changed = progress = true;
    }
  }
  return progress;
}

/**
 * Solves by logic only (no guessing), simplest technique first: copy a known cell across a sign (SIGNS), no three in
 * a row (TRIPLES), half a line is one shape (COUNT), and the ways left to fill a line under all its rules and signs
 * (LINES). `maxLevel` restricts the techniques allowed; `steps[level]` counts how many times that technique was
 * needed because nothing simpler applied.
 */
export function solveLogic(p: Shape, maxLevel = LINES): { solved: boolean; grid: number[]; steps: number[] } {
  const grid = Int8Array.from(p.givens);
  const patterns = patternsOf(p);
  const techniques = [signs, triples, counts, (q: Shape, g: Int8Array) => lines(q, patterns, g, false) === true];
  const steps = [0, 0, 0, 0];
  for (;;) {
    const used = techniques.findIndex((technique, l) => l <= maxLevel && technique(p, grid));
    if (used < 0) break;
    steps[used]++;
  }
  const out = [...grid];
  return { solved: !out.includes(EMPTY) && validate(p, out), grid: out, steps };
}

/** Counts solutions (up to `limit`) with line propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  const patterns = patternsOf(p);
  let count = 0;
  const search = (grid: Int8Array) => {
    if (count >= limit || lines(p, patterns, grid, true) === null) return;
    const i = grid.indexOf(EMPTY);
    if (i < 0) {
      if (validate(p, [...grid])) count++;
      return;
    }
    for (const v of [0, 1]) {
      const next = grid.slice();
      next[i] = v;
      search(next);
    }
  };
  search(Int8Array.from(p.givens));
  return count;
}

/** Whether a complete grid follows all the rules and matches the givens. */
export function validate(p: Shape, grid: number[]): boolean {
  const n = p.size;
  if (grid.length !== n * n || grid.some((v) => v !== 0 && v !== 1)) return false;
  if (p.givens.some((g, i) => g !== EMPTY && g !== grid[i])) return false;
  for (let l = 0; l < 2 * n; l++) {
    const line = Array.from({ length: n }, (_, k) => grid[lineCell(n, l, k)]);
    if (line.filter((v) => v === 1).length * 2 !== n || /000|111/.test(line.join(''))) return false;
  }
  return p.signs.every((sign, e) => {
    const [a, b] = edgeCells(n, e);
    return sign === NONE || (grid[a] === grid[b]) === (sign === SAME);
  });
}

/** A random complete grid, built row by row from balanced lines without three in a row. */
function randomSolution(n: number, rng: Rng): number[] {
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
  const fill = (): boolean => {
    if (rows.length === n) return true;
    for (const bits of shuffle(rng, [...linePatterns(n)])) {
      rows.push(bits);
      if (columnsOk() && fill()) return true;
      rows.pop();
    }
    return false;
  };
  fill();
  return rows.flatMap((bits) => Array.from({ length: n }, (_, c) => (bits >> c) & 1));
}

interface Level {
  /** Hardest technique the puzzle may need. */
  maxLevel: number;
  /** Share of the edges that start with a sign, before clues are taken away. */
  signs: number;
  /** Clues (shapes and signs) given back at the end, as a share of those the puzzle can't do without. */
  spare: number;
  /** How often the solve must fall back on LINES, by size. */
  lines: Record<number, number>;
  /** How often it may at most, by size; without one there is no limit. */
  most?: Record<number, number>;
}

/**
 * What each difficulty asks of a puzzle. Easy never needs more than signs, no three in a row and counting, and gets
 * a few clues it could do without; Medium may need to think about a whole line; Hard has to, again and again.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: { maxLevel: COUNT, signs: 0.6, spare: 0.25, lines: { 6: 0, 8: 0 } },
  '': { maxLevel: LINES, signs: 0.6, spare: 0, lines: { 6: 1, 8: 2 }, most: { 6: 3 } },
  h: { maxLevel: LINES, signs: 0.6, spare: 0, lines: { 6: 6, 8: 10 } },
};
/** How much later signs are taken away than shapes, where 1 is the whole length of the queue. */
const SIGN_DELAY = 0.12;
/** Grids tried for a puzzle before settling for the one that needed LINES most. */
const ATTEMPTS = 40;

/**
 * Generates a puzzle with a unique solution reachable by logic. Starting from a full random grid with signs on
 * some of its edges, shapes and signs are taken away in random order as long as the solver (with the techniques of
 * the difficulty) still finishes. The variant is a size followed by a difficulty suffix (see `VARIANTS`).
 */
export function generate(variant: string, seed: number): BalancePuzzle {
  const { size: id, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const size = Number(id);
  const level = LEVELS[difficulty];
  const rng = mulberry32(seed);
  let best: BalancePuzzle | undefined;
  let reached = -1;
  const target = level.lines[size];
  const most = level.most?.[size] ?? Infinity;
  // Out of attempts, it still goes on until a grid needs LINES at all (where the difficulty asks for it).
  for (let attempt = 0; reached < target && (attempt < ATTEMPTS || reached < Math.min(1, target)); attempt++) {
    const solution = randomSolution(size, rng);
    const givens = [...solution];
    const signsAt = Array.from({ length: edgeCount(size) }, (_, e) => {
      const [a, b] = edgeCells(size, e);
      return solution[a] === solution[b] ? SAME : DIFF;
    });
    const signsNow = signsAt.map((sign) => (rng() < level.signs ? sign : NONE));
    const p: BalancePuzzle = { size, givens, signs: signsNow, solution, variant: id + difficulty, seed };
    // Clues are shapes (0..) and signs (size²..), taken away one by one.
    const clues = [...givens.keys(), ...signsNow.flatMap((sign, e) => (sign === NONE ? [] : [size * size + e]))];
    const put = (k: number, on: boolean) => {
      if (k < size * size) givens[k] = on ? solution[k] : EMPTY;
      else signsNow[k - size * size] = on ? signsAt[k - size * size] : NONE;
    };
    const spare: number[] = [];
    // Shapes tend to go first, so that more of what is left is signs.
    const turn = new Map(clues.map((k) => [k, rng() + (k < size * size ? 0 : SIGN_DELAY)]));
    for (const k of clues.sort((a, b) => turn.get(a)! - turn.get(b)!)) {
      put(k, false);
      if (solveLogic(p, level.maxLevel).solved) spare.push(k);
      else put(k, true);
    }
    for (const k of spare.slice(0, Math.round((clues.length - spare.length) * level.spare))) put(k, true);
    const got = solveLogic(p).steps[LINES];
    // One past the limit is only kept for want of any other.
    if (got > most) best ??= p;
    else if (got > reached) [best, reached] = [p, got];
  }
  return best!;
}
