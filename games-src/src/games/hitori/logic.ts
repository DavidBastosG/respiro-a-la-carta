/**
 * Hitori: every cell holds a number 1..N. Shade cells so that
 * - no number repeats among the unshaded cells of any row or column,
 * - shaded cells never touch orthogonally,
 * - all unshaded cells form one orthogonally connected area.
 *
 * A cell whose number is unique in both its row and its column is never shaded, so only repeated numbers can be.
 * `validate`, `solveLogic` and `countSolutions` all take that as a rule. The player is not told it, so `generate`
 * also turns down any puzzle where such a cell could be shaded on top of the solution without breaking the three
 * rules above (`spareShade`): what is left has one solution under those three rules alone.
 */
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { latinSquare } from '../../core/latin';
import { mulberry32, randInt, type Rng } from '../../core/rng';
import { randomShading } from '../../core/shading';

export interface HitoriPuzzle {
  size: number;
  /** Row-major N*N numbers, each in 1..N. */
  numbers: number[];
  /** Row-major N*N, true = shaded. */
  solution: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '6', label: '6×6' },
  { id: '7', label: '7×7' },
  { id: '8', label: '8×8' },
];
export const VARIANTS = withDifficulties(SIZES);

export const DEFAULT_VARIANT = '6';

/** Technique levels for `solveLogic`: number patterns and shade/unshade propagation, then connectivity. */
export const LOCAL = 0;
export const CONNECTIVITY = 1;

const UNKNOWN = -1;
const WHITE = 0;
const BLACK = 1;

interface Ctx {
  n: number;
  numbers: ArrayLike<number>;
  /** Other cells with the same number in the same row or column, per cell. */
  twins: number[][];
  nbrs: number[][];
}

const neighbourCache = new Map<number, number[][]>();

const neighboursFor = (n: number): number[][] => {
  let nbrs = neighbourCache.get(n);
  if (!nbrs) {
    nbrs = [];
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const list: number[] = [];
      if (r > 0) list.push(i - n);
      if (c > 0) list.push(i - 1);
      if (c < n - 1) list.push(i + 1);
      if (r < n - 1) list.push(i + n);
      nbrs.push(list);
    }
    neighbourCache.set(n, nbrs);
  }
  return nbrs;
};

/** Cells of every row and column. */
const linesFor = (n: number): number[][] => {
  const lines: number[][] = [];
  for (let k = 0; k < n; k++) {
    lines.push(Array.from({ length: n }, (_, c) => k * n + c));
    lines.push(Array.from({ length: n }, (_, r) => r * n + k));
  }
  return lines;
};

const makeCtx = (n: number, numbers: ArrayLike<number>): Ctx => {
  const twins: number[][] = Array.from({ length: n * n }, () => []);
  for (const line of linesFor(n)) {
    for (const i of line) for (const j of line) if (i !== j && numbers[i] === numbers[j]) twins[i].push(j);
  }
  return { n, numbers, twins, nbrs: neighboursFor(n) };
};

/**
 * Sets cells and propagates the local rules until quiet: neighbours of a shaded cell are unshaded, and an unshaded
 * cell shades every equal number in its row and column. Returns false on a contradiction.
 */
const assign = (ctx: Ctx, state: Int8Array, cells: number[], values: number[]): boolean => {
  const queue: number[] = [];
  const set = (i: number, v: number): boolean => {
    if (state[i] === v) return true;
    if (state[i] !== UNKNOWN) return false;
    state[i] = v;
    queue.push(i);
    return true;
  };
  for (let k = 0; k < cells.length; k++) if (!set(cells[k], values[k])) return false;
  while (queue.length > 0) {
    const i = queue.pop()!;
    if (state[i] === BLACK) {
      for (const j of ctx.nbrs[i]) if (!set(j, WHITE)) return false;
    } else {
      for (const j of ctx.twins[i]) if (!set(j, BLACK)) return false;
    }
  }
  return true;
};

/**
 * Connectivity: the non-shaded cells must stay connected, so an unknown articulation point of the graph of
 * non-shaded cells must be unshaded (shading it would split them, and every resulting part would contain a cell
 * that cannot be shaded). Returns the cells to unshade, or null if the non-shaded cells are already disconnected.
 */
const cutCells = (ctx: Ctx, state: Int8Array): number[] | null => {
  const { nbrs } = ctx;
  const size = state.length;
  const disc = new Int16Array(size).fill(-1);
  const low = new Int16Array(size);
  const cuts: number[] = [];
  let time = 0;
  const dfs = (u: number, parent: number): void => {
    disc[u] = low[u] = time++;
    let children = 0;
    let isCut = false;
    for (const v of nbrs[u]) {
      if (state[v] === BLACK) continue;
      if (disc[v] < 0) {
        children++;
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);
        if (parent >= 0 && low[v] >= disc[u]) isCut = true;
      } else if (v !== parent) {
        low[u] = Math.min(low[u], disc[v]);
      }
    }
    if ((parent < 0 ? children > 1 : isCut) && state[u] === UNKNOWN) cuts.push(u);
  };
  let open = 0;
  for (let i = 0; i < size; i++) {
    if (state[i] === BLACK) continue;
    open++;
    if (time === 0) dfs(i, -1);
  }
  return time === open ? cuts : null;
};

/**
 * Applies connectivity and propagation until nothing changes. Returns how many times connectivity found something
 * that propagation alone had not, or -1 on a contradiction.
 */
const deduce = (ctx: Ctx, state: Int8Array): number => {
  for (let rounds = 0; ; rounds++) {
    const cuts = cutCells(ctx, state);
    if (!cuts) return -1;
    if (cuts.length === 0) return rounds;
    if (!assign(ctx, state, cuts, cuts.map(() => WHITE))) return -1;
  }
};

/**
 * Static number patterns, valid for every solution:
 * - unique numbers (in both row and column) are unshaded (convention),
 * - sandwich: in A x A the middle cell is unshaded (one of the A's is shaded and it must not touch a shaded cell),
 * - adjacent pair: in A A one of them is shaded, so every other A in that line is shaded.
 */
const staticDeductions = (ctx: Ctx): { cells: number[]; values: number[] } => {
  const { n, numbers, twins } = ctx;
  const cells: number[] = [];
  const values: number[] = [];
  const add = (i: number, v: number) => {
    cells.push(i);
    values.push(v);
  };
  for (let i = 0; i < n * n; i++) if (twins[i].length === 0) add(i, WHITE);
  for (const line of linesFor(n)) {
    for (let k = 0; k + 1 < n; k++) {
      const a = numbers[line[k]];
      if (k + 2 < n && numbers[line[k + 2]] === a) add(line[k + 1], WHITE);
      if (numbers[line[k + 1]] !== a) continue;
      for (let m = 0; m < n; m++) if (m !== k && m !== k + 1 && numbers[line[m]] === a) add(line[m], BLACK);
    }
  }
  return { cells, values };
};

/** The state after the static patterns and propagation, before any connectivity; null on a contradiction. */
const localState = (ctx: Ctx): Int8Array | null => {
  const state = new Int8Array(ctx.n * ctx.n).fill(UNKNOWN);
  const { cells, values } = staticDeductions(ctx);
  return assign(ctx, state, cells, values) ? state : null;
};

const initialState = (ctx: Ctx): Int8Array | null => {
  const state = localState(ctx);
  return state && deduce(ctx, state) >= 0 ? state : null;
};

/**
 * Human-style solver using only sound deductions (unique numbers, sandwich, adjacent pair, shaded/unshaded
 * propagation and connectivity), without guessing. `shaded` marks the cells known to be shaded. `maxLevel` LOCAL
 * leaves connectivity out. `open` is how many cells the local rules leave undecided, and `rounds` how many times
 * connectivity was needed because they were stuck.
 */
export function solveLogic(
  puzzle: HitoriPuzzle,
  maxLevel = CONNECTIVITY,
): { solved: boolean; shaded: boolean[]; rounds: number; open: number } {
  const ctx = makeCtx(puzzle.size, puzzle.numbers);
  const state = localState(ctx);
  const open = state ? state.reduce((sum, v) => sum + (v === UNKNOWN ? 1 : 0), 0) : 0;
  const rounds = state && maxLevel >= CONNECTIVITY ? deduce(ctx, state) : 0;
  if (!state || rounds < 0) return { solved: false, shaded: puzzle.numbers.map(() => false), rounds: 0, open };
  const shaded = Array.from(state, (v) => v === BLACK);
  return { solved: !state.includes(UNKNOWN) && validate(puzzle, shaded), shaded, rounds, open };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking on the most constrained unknown cell. */
export function countSolutions(puzzle: HitoriPuzzle, limit = 2): number {
  const ctx = makeCtx(puzzle.size, puzzle.numbers);
  let count = 0;
  const search = (state: Int8Array): void => {
    let best = -1;
    let bestScore = -1;
    for (let i = 0; i < state.length; i++) {
      if (state[i] !== UNKNOWN) continue;
      let score = 0;
      for (const j of ctx.twins[i]) if (state[j] === UNKNOWN) score++;
      if (score > bestScore) [best, bestScore] = [i, score];
    }
    if (best < 0) {
      if (validate(puzzle, Array.from(state, (v) => v === BLACK))) count++;
      return;
    }
    for (const v of [BLACK, WHITE]) {
      const next = state.slice();
      if (assign(ctx, next, [best], [v]) && deduce(ctx, next) >= 0) search(next);
      if (count >= limit) return;
    }
  };
  const state = initialState(ctx);
  if (state) search(state);
  return count;
}

/** Checks that `grid` (true = shaded) is a complete, valid solution of the puzzle under all the rules. */
export function validate(puzzle: HitoriPuzzle, grid: boolean[]): boolean {
  const { size: n, numbers } = puzzle;
  if (grid.length !== n * n) return false;
  const at = (r: number, c: number) => numbers[r * n + c];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!grid[r * n + c]) continue;
      if ((r + 1 < n && grid[(r + 1) * n + c]) || (c + 1 < n && grid[r * n + c + 1])) return false;
      let repeated = false;
      for (let k = 0; k < n; k++) {
        if ((k !== c && at(r, k) === at(r, c)) || (k !== r && at(k, c) === at(r, c))) repeated = true;
      }
      if (!repeated) return false;
    }
  }
  for (let k = 0; k < n; k++) {
    const rowSeen = new Set<number>();
    const colSeen = new Set<number>();
    for (let m = 0; m < n; m++) {
      if (!grid[k * n + m]) {
        if (rowSeen.has(at(k, m))) return false;
        rowSeen.add(at(k, m));
      }
      if (!grid[m * n + k]) {
        if (colSeen.has(at(m, k))) return false;
        colSeen.add(at(m, k));
      }
    }
  }
  const start = grid.indexOf(false);
  if (start < 0) return false;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length > 0) {
    const i = stack.pop()!;
    const r = Math.floor(i / n);
    const c = i % n;
    const next = [r > 0 ? i - n : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1];
    for (const j of next) {
      if (j >= 0 && !grid[j] && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === grid.filter((s) => !s).length;
}

/**
 * A cell that could be shaded on top of `shaded` without breaking a rule the player is told: one whose number
 * is alone in its row and column, that touches no shaded cell and doesn't hold the unshaded cells together.
 * -1 if there is none. Any second fill of a puzzle with one solution is that solution plus such cells, and
 * each of them can then be added alone, so -1 means the solution is the only fill.
 */
export function spareShade(puzzle: HitoriPuzzle, shaded: boolean[]): number {
  const { nbrs, twins } = makeCtx(puzzle.size, puzzle.numbers);
  for (let i = 0; i < shaded.length; i++) {
    if (shaded[i] || twins[i].length > 0 || nbrs[i].some((j) => shaded[j])) continue;
    const start = shaded.findIndex((s, j) => !s && j !== i);
    const seen = new Set([start]);
    const stack = [start];
    while (stack.length > 0) {
      for (const j of nbrs[stack.pop()!]) {
        if (j === i || shaded[j] || seen.has(j)) continue;
        seen.add(j);
        stack.push(j);
      }
    }
    if (seen.size === shaded.filter((s) => !s).length - 1) return i;
  }
  return -1;
}

/** How much of the grid is shaded: this much, plus up to `SHADE_SPAN` more. */
const SHADE_MIN = 0.25;
const SHADE_SPAN = 0.1;

/** Gives each shaded cell the number of a random unshaded cell in its row or column. */
const disguise = (rng: Rng, n: number, latin: number[], shaded: boolean[]): number[] => {
  const numbers = latin.slice();
  for (let i = 0; i < n * n; i++) {
    if (!shaded[i]) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    const sources: number[] = [];
    for (let k = 0; k < n; k++) {
      if (!shaded[r * n + k]) sources.push(r * n + k);
      if (!shaded[k * n + c]) sources.push(k * n + c);
    }
    numbers[i] = latin[sources[randInt(rng, sources.length)]];
  }
  return numbers;
};

/** What Hard asks for: connectivity needed this many times, with a fifth of the grid still open the first time. */
const HARD_ROUNDS = 3;
const HARD_OPEN = 0.2;
/** Disguises tried at Easy and Hard before settling for the closest puzzle seen. */
const MAX_TRIES = 4000;

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely, and no other way to shade it
 * within the three rules the player is told. Deterministic per (variant, seed).
 * Medium takes the first such puzzle; Easy wants one the local rules solve alone, and Hard one where they get stuck
 * `HARD_ROUNDS` times.
 */
export function generate(variant: string, seed: number): HitoriPuzzle {
  const { size: sizeId, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const size = Number(sizeId);
  const rng = mulberry32(seed);
  // How far a puzzle is from what the difficulty asks for; 0 = it fits.
  const miss = (rounds: number, open: number): number => {
    if (difficulty === '') return 0;
    if (difficulty === 'e') return rounds;
    return Math.max(0, HARD_ROUNDS - rounds) + Math.max(0, HARD_OPEN - open / (size * size));
  };
  let best: HitoriPuzzle | null = null;
  let bestMiss = Infinity;
  for (let tries = 0; ; ) {
    const latin = latinSquare(rng, size);
    const shaded = randomShading(rng, size, SHADE_MIN, SHADE_SPAN);
    for (let attempt = 0; attempt < 8; attempt++, tries++) {
      const numbers = disguise(rng, size, latin, shaded);
      const puzzle: HitoriPuzzle = { size, numbers, solution: [], variant: sizeId + difficulty, seed };
      const result = solveLogic(puzzle);
      if (!result.solved || countSolutions(puzzle) !== 1 || spareShade(puzzle, result.shaded) >= 0) continue;
      const m = miss(result.rounds, result.open);
      if (m < bestMiss) [best, bestMiss] = [{ ...puzzle, solution: result.shaded }, m];
      if (m === 0) return best!;
    }
    if (best && tries >= MAX_TRIES) return best;
  }
}
