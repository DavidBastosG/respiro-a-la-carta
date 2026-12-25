import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, randomSeed } from '../../core/rng';

/** Solver knowledge about a cell: unknown, known empty, or known filled. */
export const UNKNOWN = -1;
export const EMPTY = 0;
export const FILLED = 1;
export type Knowledge = typeof UNKNOWN | typeof EMPTY | typeof FILLED;

export type Clue = number[];

export interface Puzzle {
  size: number;
  rows: Clue[];
  cols: Clue[];
  /** Row-major solution, 1 = filled, 0 = empty. */
  solution: number[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '10', label: '10×10' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '10';

/** Lengths of consecutive filled runs. An empty line yields `[]`. */
export function lineClue(line: ArrayLike<number>): Clue {
  const clue: Clue = [];
  let run = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === FILLED) {
      run++;
    } else if (run > 0) {
      clue.push(run);
      run = 0;
    }
  }
  if (run > 0) clue.push(run);
  return clue;
}

export function row<T>(grid: T[], size: number, r: number): T[] {
  return grid.slice(r * size, r * size + size);
}

export function col<T>(grid: T[], size: number, c: number): T[] {
  const out: T[] = [];
  for (let r = 0; r < size; r++) out.push(grid[r * size + c]);
  return out;
}

export function cluesFor(solution: number[], size: number): { rows: Clue[]; cols: Clue[] } {
  const rows: Clue[] = [];
  const cols: Clue[] = [];
  for (let i = 0; i < size; i++) {
    rows.push(lineClue(row(solution, size, i)));
    cols.push(lineClue(col(solution, size, i)));
  }
  return { rows, cols };
}

/**
 * Deduces everything that can be known about a single line given its clue and
 * the current knowledge. Returns `null` if the line is contradictory.
 *
 * Considers every valid placement of the clue's blocks (memoized, so it runs in
 * polynomial time) and keeps the cells that agree across all of them.
 */
export function solveLine(clue: Clue, line: Knowledge[]): Knowledge[] | null {
  const n = line.length;
  const blocks = clue.filter((b) => b > 0);
  const canFill = new Array<boolean>(n).fill(false);
  const canEmpty = new Array<boolean>(n).fill(false);
  const memo = new Map<number, boolean>();

  const mark = (arr: boolean[], from: number, to: number) => {
    for (let i = from; i < to; i++) arr[i] = true;
  };

  // Whether blocks[bi..] can be placed starting at or after `pos`. Every call
  // is reached through a consistent prefix, so when a placement has a feasible
  // suffix the cells it covers can be marked as possible.
  const place = (bi: number, pos: number): boolean => {
    const key = bi * (n + 2) + pos;
    const cached = memo.get(key);
    if (cached !== undefined) return cached;

    let ok = false;
    if (bi === blocks.length) {
      ok = true;
      for (let i = pos; i < n; i++) {
        if (line[i] === FILLED) {
          ok = false;
          break;
        }
      }
      if (ok) mark(canEmpty, pos, n);
    } else {
      const len = blocks[bi];
      for (let start = pos; start + len <= n; start++) {
        // The gap before this block must be empty; once it hits a filled
        // cell, no later start can work either.
        if (start > pos && line[start - 1] === FILLED) break;
        let fits = true;
        for (let i = start; i < start + len; i++) {
          if (line[i] === EMPTY) {
            fits = false;
            break;
          }
        }
        if (!fits) continue;
        const end = start + len;
        if (end < n && line[end] === FILLED) continue;
        if (place(bi + 1, end < n ? end + 1 : n)) {
          ok = true;
          mark(canEmpty, pos, start);
          mark(canFill, start, end);
          if (end < n) canEmpty[end] = true;
        }
      }
    }

    memo.set(key, ok);
    return ok;
  };

  if (!place(0, 0)) return null;

  return line.map((_, i) => {
    if (canFill[i] && !canEmpty[i]) return FILLED;
    if (canEmpty[i] && !canFill[i]) return EMPTY;
    return UNKNOWN;
  });
}

export interface SolveResult {
  grid: Knowledge[];
  /** Every cell was determined by line logic alone. */
  solved: boolean;
  contradiction: boolean;
}

/**
 * Solves a puzzle using only line-by-line logical deduction (no guessing or
 * backtracking). If this fully solves a puzzle, its solution is unique and can
 * be reached by a human reasoning one row/column at a time.
 */
export function solveLogically(rows: Clue[], cols: Clue[]): SolveResult {
  const size = rows.length;
  const grid: Knowledge[] = new Array(size * size).fill(UNKNOWN);
  const dirtyRows = new Set<number>(rows.keys());
  const dirtyCols = new Set<number>(cols.keys());

  while (dirtyRows.size > 0 || dirtyCols.size > 0) {
    for (const r of [...dirtyRows]) {
      dirtyRows.delete(r);
      const next = solveLine(rows[r], row(grid, size, r));
      if (!next) return { grid, solved: false, contradiction: true };
      for (let c = 0; c < size; c++) {
        const i = r * size + c;
        if (grid[i] !== next[c]) {
          grid[i] = next[c];
          dirtyCols.add(c);
        }
      }
    }
    for (const c of [...dirtyCols]) {
      dirtyCols.delete(c);
      const next = solveLine(cols[c], col(grid, size, c));
      if (!next) return { grid, solved: false, contradiction: true };
      for (let r = 0; r < size; r++) {
        const i = r * size + c;
        if (grid[i] !== next[r]) {
          grid[i] = next[r];
          dirtyRows.add(r);
        }
      }
    }
  }

  return { grid, solved: !grid.includes(UNKNOWN), contradiction: false };
}

/**
 * How a solve by line logic goes when every line of a round works on what the previous round left: the number of
 * cells each round settles. They add up to the whole grid exactly when `solveLogically` solves the puzzle. The first
 * round is what the clues give away on their own; a long tail of small rounds means the lines have to be played off
 * against each other many times.
 */
export function solveRounds(rows: Clue[], cols: Clue[]): number[] {
  const size = rows.length;
  const grid: Knowledge[] = new Array(size * size).fill(UNKNOWN);
  const rounds: number[] = [];
  // Lines 0..size-1 are the rows, the rest the columns. A line is worth another look once a cell of it is settled.
  let dirty = new Set<number>(Array.from({ length: 2 * size }, (_, line) => line));
  while (dirty.size > 0) {
    const settled = new Map<number, Knowledge>();
    for (const line of dirty) {
      const k = line % size;
      const next = line < size ? solveLine(rows[k], row(grid, size, k)) : solveLine(cols[k], col(grid, size, k));
      if (!next) return rounds;
      next.forEach((v, j) => {
        const i = line < size ? k * size + j : j * size + k;
        if (v !== grid[i]) settled.set(i, v);
      });
    }
    dirty = new Set();
    for (const [i, v] of settled) {
      grid[i] = v;
      dirty.add(Math.floor(i / size)).add(size + (i % size));
    }
    if (settled.size > 0) rounds.push(settled.size);
  }
  return rounds;
}

/** Most rounds (see `solveRounds`) an Easy puzzle takes, and fewest a Hard one does, by size. */
export const EASY_ROUNDS: Record<number, number> = { 5: 3, 10: 4 };
export const HARD_ROUNDS: Record<number, number> = { 5: 5, 10: 12 };
/** Share of the grid the first round settles: at least this on Easy, at most this on Hard. */
export const EASY_START = 0.5;
export const HARD_START: Record<number, number> = { 5: 0.4, 10: 0.2 };
/** Pictures tried before settling for the closest one seen. */
const ATTEMPTS = 500;

interface Level {
  /** Share of filled cells: the lowest, and how far above it a picture may go. Fuller pictures have bigger clues. */
  density: [number, number];
  /** Whether a picture of this size will do whose solve settles this many cells in each round. */
  accept: (rounds: number[], size: number) => boolean;
  /** Of two pictures that won't do, the one with the higher rank is closer. */
  rank: (rounds: number[]) => number;
}

/**
 * What each difficulty (by variant suffix) asks of a picture. Easy pictures are fuller, give half the grid away on
 * the first pass over the lines and are done in a few more; Medium takes whatever line logic solves; Hard pictures
 * are sparser, give little away at first and take many rounds of playing rows off against columns.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: {
    density: [0.6, 0.12],
    accept: (rounds, size) => rounds.length <= EASY_ROUNDS[size] && rounds[0] >= size * size * EASY_START,
    rank: (rounds) => -rounds.length,
  },
  '': { density: [0.5, 0.15], accept: () => true, rank: () => 0 },
  h: {
    density: [0.4, 0.1],
    accept: (rounds, size) => rounds.length >= HARD_ROUNDS[size] && rounds[0] <= size * size * HARD_START[size],
    rank: (rounds) => rounds.length,
  },
};

/** Random grids are drawn until line logic solves one the way the difficulty asks. */
function make(size: number, difficulty: Difficulty, seed: number): Puzzle {
  const level = LEVELS[difficulty];
  const rng = mulberry32(seed);
  let best: Puzzle | undefined;
  let bestRank = -Infinity;
  for (let attempt = 0; attempt < ATTEMPTS || !best; attempt++) {
    const density = level.density[0] + rng() * level.density[1];
    const solution = Array.from({ length: size * size }, () => (rng() < density ? FILLED : EMPTY));
    const { rows, cols } = cluesFor(solution, size);
    // Fully blank lines make for dull puzzles.
    if (rows.some((c) => c.length === 0) || cols.some((c) => c.length === 0)) continue;
    const rounds = solveRounds(rows, cols);
    if (rounds.reduce((sum, count) => sum + count, 0) < size * size) continue;
    const puzzle: Puzzle = { size, rows, cols, solution, variant: size + difficulty, seed };
    if (level.accept(rounds, size)) return puzzle;
    if (level.rank(rounds) > bestRank) {
      best = puzzle;
      bestRank = level.rank(rounds);
    }
  }
  return best!;
}

/**
 * Generates a Medium puzzle of any size whose unique solution can be reached purely by logic.
 * The same seed always produces the same puzzle.
 */
export function generatePuzzle(size = 10, seed = randomSeed()): Puzzle {
  return make(size, '', seed);
}

/**
 * Generates a puzzle whose unique solution can be reached purely by logic. Deterministic per (variant, seed); the
 * variant is a size followed by a difficulty suffix (see `VARIANTS`).
 */
export function generate(variant: string, seed: number): Puzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  return make(Number(size), difficulty, seed);
}
