/**
 * Tents: every tree gets exactly one tent on an orthogonally adjacent cell (a 1:1 matching), tents never touch each
 * other (not even diagonally), and the numbers give how many tents each row and column holds.
 */
import { ANY, countBetween, fixpoint, gridNeighbours, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, shuffle, type Rng } from '../../core/rng';

export interface TentsPuzzle {
  size: number;
  /** Row-major, true = tree. */
  trees: boolean[];
  /** Tents per row / column. */
  rowCounts: number[];
  colCounts: number[];
  /** Row-major, true = tent. */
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

/** Neighbour lists per board size, built once: generating a puzzle goes through a great many layouts. */
const neighbours = (diagonal: boolean) => {
  const bySize = new Map<number, number[][]>();
  return (n: number): number[][] => {
    if (!bySize.has(n)) bySize.set(n, gridNeighbours(n, n, diagonal));
    return bySize.get(n)!;
  };
};
const orth = neighbours(false);
const king = neighbours(true);

type Shape = Pick<TentsPuzzle, 'size' | 'trees' | 'rowCounts' | 'colCounts'>;

/**
 * The propagators (human deductions) for a puzzle. `basic` are the ones read straight off the rules; `shared` is the
 * "common neighbour of a tree's candidates" reasoning, applied to the first tree where it rules something out
 * (returns whether it did).
 */
function propagators(p: Shape): { basic: Propagator[]; shared: (d: Doms) => boolean } {
  const n = p.size;
  const o = orth(n);
  const k = king(n);
  const basic: Propagator[] = [];
  const treeCount = p.trees.filter(Boolean).length;
  const treeCells = p.trees.flatMap((t, i) => (t ? [i] : []));
  for (let r = 0; r < n; r++) {
    basic.push(countBetween(Array.from({ length: n }, (_, c) => r * n + c), p.rowCounts[r]));
    basic.push(countBetween(Array.from({ length: n }, (_, c) => c * n + r), p.colCounts[r]));
  }
  basic.push(countBetween(Array.from({ length: n * n }, (_, i) => i), treeCount));
  // A tent touches no other tent.
  basic.push((d) => {
    for (let i = 0; i < d.length; i++) {
      if (d[i] !== YES) continue;
      for (const j of k[i]) {
        if (d[j] === YES) return false;
        d[j] &= NO;
      }
    }
    return true;
  });
  // Every tree needs a tent next to it.
  basic.push((d) => {
    for (const t of treeCells) {
      const cand = o[t].filter((j) => d[j] & YES);
      if (cand.length === 0) return false;
      if (cand.length === 1) d[cand[0]] = YES;
    }
    return true;
  });
  // A tree whose possible tents all touch a cell rules that cell out.
  const shared = (d: Doms): boolean => {
    for (const t of treeCells) {
      const cand = o[t].filter((j) => d[j] & YES);
      if (cand.some((j) => d[j] === YES)) continue;
      const seen = new Map<number, number>();
      for (const j of cand) for (const x of k[j]) seen.set(x, (seen.get(x) ?? 0) + 1);
      let found = false;
      for (const [x, c] of seen) {
        if (c !== cand.length || cand.includes(x) || d[x] !== ANY) continue;
        d[x] = NO;
        found = true;
      }
      if (found) return true;
    }
    return false;
  };
  return { basic, shared };
}

/** Runs the basic deductions to exhaustion, then one `shared` deduction whenever they run dry; `stuck` counts those. */
function deduce(p: Shape, d: Doms, useShared = true): { ok: boolean; stuck: number } {
  const { basic, shared } = propagators(p);
  for (let stuck = 0; ; stuck++) {
    if (!fixpoint(d, basic)) return { ok: false, stuck };
    if (!useShared || !shared(d)) return { ok: true, stuck };
  }
}

/**
 * How long the chain of deductions is: the number of rounds a solve takes when every basic deduction of a round
 * works on what the previous round left (a `shared` deduction counts as a round of its own). `first` is the share of
 * the squares beside a tree that the first round settles.
 */
export function solveRounds(p: Shape): { rounds: number; first: number } {
  const { basic, shared } = propagators(p);
  const d = startDoms(p);
  const open = d.filter((m) => m === ANY).length;
  let first = 0;
  for (let rounds = 0; ; rounds++) {
    const next = d.slice();
    for (const prop of basic) {
      const copy = d.slice();
      prop(copy);
      next.forEach((m, i) => (next[i] = m & copy[i]));
    }
    if (next.every((m, i) => m === d[i]) && !shared(next)) return { rounds, first };
    d.set(next);
    if (!rounds) first = 1 - d.filter((m) => m === ANY).length / open;
  }
}

function startDoms(p: Shape): Doms {
  const n = p.size;
  const o = orth(n);
  const d = new Uint32Array(n * n).fill(ANY);
  for (let i = 0; i < n * n; i++) if (p.trees[i] || !o[i].some((j) => p.trees[j])) d[i] = NO;
  return d;
}

/** Perfect matching between trees and tents over orthogonal adjacency. */
function matches(n: number, trees: boolean[], tents: boolean[]): boolean {
  const o = orth(n);
  const owner = new Map<number, number>();
  const treeCells = trees.flatMap((t, i) => (t ? [i] : []));
  if (treeCells.length !== tents.filter(Boolean).length) return false;
  const augment = (t: number, seen: Set<number>): boolean => {
    for (const j of o[t]) {
      if (!tents[j] || seen.has(j)) continue;
      seen.add(j);
      const other = owner.get(j);
      if (other === undefined || augment(other, seen)) {
        owner.set(j, t);
        return true;
      }
    }
    return false;
  };
  return treeCells.every((t) => augment(t, new Set()));
}

/** Checks that `grid` (true = tent) satisfies every rule. */
export function validate(p: TentsPuzzle, grid: boolean[]): boolean {
  const n = p.size;
  if (grid.length !== n * n) return false;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      if (!grid[i]) continue;
      if (p.trees[i]) return false;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if ((dr || dc) && rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr * n + cc]) return false;
        }
      }
    }
  }
  for (let k = 0; k < n; k++) {
    let row = 0;
    let col = 0;
    for (let m = 0; m < n; m++) {
      if (grid[k * n + m]) row++;
      if (grid[m * n + k]) col++;
    }
    if (row !== p.rowCounts[k] || col !== p.colCounts[k]) return false;
  }
  return matches(n, p.trees, grid);
}

/**
 * Human-style solver (no guessing). `tents` marks the cells known to be tents; `stuck` is how many times the basic
 * deductions (counts, a tree's last free neighbour, no touching) ran dry and the common neighbour of a tree's
 * candidates got them going again. Without `shared` only the basic ones are used.
 */
export function solveLogic(p: Shape, shared = true): { solved: boolean; tents: boolean[]; stuck: number } {
  const d = startDoms(p);
  const { ok, stuck } = deduce(p, d, shared);
  const tents = Array.from(d, (m) => m === YES);
  const solved = ok && d.every((m) => m === YES || m === NO) && validate({ ...(p as TentsPuzzle) }, tents);
  return { solved, tents, stuck };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  const { basic, shared } = propagators(p);
  const props = [...basic, (d: Doms) => shared(d) || true];
  return search(startDoms(p), props, (v) => validate(p as TentsPuzzle, v.map((x) => x === 1)), limit);
}

/** Random layout: tents first (non-touching), each with a tree beside it. */
function layout(rng: Rng, n: number): { trees: boolean[]; tents: boolean[] } | null {
  const o = orth(n);
  const k = king(n);
  const trees = new Array<boolean>(n * n).fill(false);
  const tents = new Array<boolean>(n * n).fill(false);
  const target = Math.round(n * n * (0.19 + 0.05 * rng()));
  let placed = 0;
  for (const i of shuffle(rng, Array.from({ length: n * n }, (_, x) => x))) {
    if (placed >= target) break;
    if (trees[i] || tents[i] || k[i].some((j) => tents[j])) continue;
    const spots = shuffle(
      rng,
      o[i].filter((j) => !trees[j] && !tents[j]),
    );
    if (spots.length === 0) continue;
    tents[i] = true;
    trees[spots[0]] = true;
    placed++;
  }
  return placed === target ? { trees, tents } : null;
}

/** Times the solver must get stuck on a Hard puzzle. */
export const HARD_STUCK = 2;

/**
 * What each difficulty (by variant suffix) asks of a layout that the solver solved getting stuck `stuck` times. Easy
 * never needs the common-neighbour reasoning, gives away half of the squares beside a tree at once and settles the
 * rest in a short chain of deductions; Medium gets stuck without the common-neighbour reasoning at least once, but
 * fewer than `HARD_STUCK` times; Hard gets stuck `HARD_STUCK` times or more.
 */
const LEVELS: Record<Difficulty, (p: Shape, stuck: number) => boolean> = {
  e: (p, stuck) => {
    if (stuck) return false;
    const { rounds, first } = solveRounds(p);
    return first >= 0.5 && rounds <= p.size / 2;
  },
  '': (_, stuck) => stuck >= 1 && stuck < HARD_STUCK,
  h: (_, stuck) => stuck >= HARD_STUCK,
};

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely: layouts are re-rolled until one is
 * solved the way the difficulty asks (the rarest kind, a 6×6 Hard, is about one layout in a thousand). Deterministic
 * per (variant, seed); the variant is a size followed by a difficulty suffix (see `VARIANTS`).
 */
export function generate(variant: string, seed: number): TentsPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const accept = LEVELS[difficulty];
  const rng = mulberry32(seed);
  for (;;) {
    const lay = layout(rng, n);
    if (!lay) continue;
    const rowCounts = Array.from({ length: n }, (_, r) => lay.tents.slice(r * n, r * n + n).filter(Boolean).length);
    const colCounts = Array.from({ length: n }, (_, c) => lay.tents.filter((t, i) => t && i % n === c).length);
    const base = { size: n, trees: lay.trees, rowCounts, colCounts };
    // Trees whose tent could go in more than one place make a puzzle ambiguous; solveLogic decides.
    const result = solveLogic(base);
    if (!result.solved || !accept(base, result.stuck)) continue;
    const p: TentsPuzzle = { ...base, solution: result.tents, variant: size + difficulty, seed };
    if (countSolutions(p) === 1) return p;
  }
}
