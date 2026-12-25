/**
 * Shikaku: cut the grid into rectangles so that each one holds exactly one number, and that number is its area.
 */
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { mulberry32, randInt, type Rng } from '../../core/rng';

/** A rectangle as [top, left, bottom, right], all inclusive. */
export type Rect = [number, number, number, number];

export interface ShikakuPuzzle {
  size: number;
  /** Per cell: 0, or the area of the rectangle the cell belongs to. One per rectangle. */
  clues: number[];
  /** The rectangles of the solution, in reading order of their top-left corners. */
  rects: Rect[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string; size: number; maxArea: number }[] = [
  { id: '6', label: '6×6', size: 6, maxArea: 9 },
  { id: '8', label: '8×8', size: 8, maxArea: 12 },
  { id: '10', label: '10×10', size: 10, maxArea: 16 },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '8';

type Shape = Pick<ShikakuPuzzle, 'size' | 'clues'>;

export const area = ([r0, c0, r1, c1]: Rect): number => (r1 - r0 + 1) * (c1 - c0 + 1);
const holds = ([r0, c0, r1, c1]: Rect, n: number, i: number): boolean => {
  const [r, c] = [Math.floor(i / n), i % n];
  return r >= r0 && r <= r1 && c >= c0 && c <= c1;
};
export function cellsOf([r0, c0, r1, c1]: Rect, n: number): number[] {
  const out: number[] = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push(r * n + c);
  return out;
}

/** The solver's view of a puzzle: its numbers, and for each one the rectangles it could be given. */
interface Model {
  n: number;
  /** Cell of each number. */
  at: number[];
  /** Per number: every rectangle of its area around it that holds no other number. */
  options: { rect: Rect; cells: number[] }[][];
}

function model(p: Shape): Model {
  const n = p.size;
  const at = p.clues.flatMap((a, i) => (a ? [i] : []));
  const options = at.map((i) => {
    const [r, c] = [Math.floor(i / n), i % n];
    const out: Model['options'][number] = [];
    for (let h = 1; h <= n; h++) {
      const w = p.clues[i] / h;
      if (!Number.isInteger(w) || w > n) continue;
      for (let r0 = Math.max(0, r - h + 1); r0 <= Math.min(r, n - h); r0++) {
        for (let c0 = Math.max(0, c - w + 1); c0 <= Math.min(c, n - w); c0++) {
          const rect: Rect = [r0, c0, r0 + h - 1, c0 + w - 1];
          const cells = cellsOf(rect, n);
          if (cells.every((j) => j === i || !p.clues[j])) out.push({ rect, cells });
        }
      }
    }
    return out;
  });
  return { n, at, options };
}

/** Which options are still possible, per number. */
type Live = Uint8Array[];

/** Technique levels for `solveLogic`, simplest first. */
export const PLACE = 0;
export const REACH = 1;
export const OVERLAP = 2;
export const LOOKAHEAD = 3;

/**
 * The deductions up to `level`, to exhaustion. PLACE: a rectangle can't use a cell of a number that has a single
 * rectangle left. REACH: a cell only one number can still reach must be in that number's rectangle. OVERLAP: a cell
 * that every remaining rectangle of a number covers belongs to it already, so no other number may use it.
 * Returns false on a contradiction (a number with no rectangle left, or a cell nobody can reach).
 */
function propagate(m: Model, live: Live, level = OVERLAP): boolean {
  const cells = m.n * m.n;
  const owner = new Int16Array(cells);
  const reach = new Int16Array(cells);
  const only = new Int16Array(cells);
  const hits = new Int16Array(cells);
  for (;;) {
    let changed = false;
    owner.fill(-1);
    reach.fill(0);
    for (let k = 0; k < m.at.length; k++) {
      hits.fill(0);
      let count = 0;
      m.options[k].forEach((o, j) => {
        if (!live[k][j]) return;
        count++;
        for (const c of o.cells) hits[c]++;
      });
      if (count === 0) return false;
      for (let c = 0; c < cells; c++) {
        if (!hits[c]) continue;
        reach[c]++;
        only[c] = k;
        if (hits[c] < count || (count > 1 && level < OVERLAP)) continue;
        if (owner[c] >= 0) return false;
        owner[c] = k;
      }
    }
    for (let c = 0; c < cells; c++) if (!reach[c]) return false;
    for (let k = 0; k < m.at.length; k++) {
      m.options[k].forEach((o, j) => {
        if (live[k][j] && o.cells.some((c) => owner[c] >= 0 && owner[c] !== k)) {
          live[k][j] = 0;
          changed = true;
        }
      });
    }
    for (let c = 0; c < cells && level >= REACH; c++) {
      if (reach[c] !== 1) continue;
      const k = only[c];
      m.options[k].forEach((o, j) => {
        if (live[k][j] && !holds(o.rect, m.n, c)) {
          live[k][j] = 0;
          changed = true;
        }
      });
    }
    if (!changed) return true;
  }
}

const startLive = (m: Model): Live => m.options.map((o) => new Uint8Array(o.length).fill(1));
const count = (flags: Uint8Array): number => flags.reduce((a, b) => a + b, 0);

/** The rectangles drawn by a decided `live`, in the order of the numbers. */
const chosen = (m: Model, live: Live): Rect[] => live.map((flags, k) => m.options[k][flags.indexOf(1)].rect);

/** Checks that `rects` is a valid answer: they tile the grid and each holds one number, equal to its area. */
export function validate(p: Shape, rects: Rect[]): boolean {
  const n = p.size;
  const seen = new Uint8Array(n * n);
  for (const rect of rects) {
    const [r0, c0, r1, c1] = rect;
    if (![r0, c0, r1, c1].every(Number.isInteger) || r0 < 0 || c0 < 0 || r1 >= n || c1 >= n || r0 > r1 || c0 > c1) return false;
    const cells = cellsOf(rect, n);
    const numbers = cells.filter((i) => p.clues[i]);
    if (numbers.length !== 1 || p.clues[numbers[0]] !== cells.length) return false;
    for (const i of cells) {
      if (seen[i]) return false;
      seen[i] = 1;
    }
  }
  return seen.every(Boolean);
}

/**
 * Human-style solver (no guessing): the plain deductions of `propagate`, plus (with `lookahead`) one-step lookahead:
 * assume a rectangle for a number and rule it out if that leads to a contradiction. `rects` is the answer when
 * solved; `lookaheads` counts the rectangles ruled out that way, i.e. how often the plain deductions were stuck.
 */
export function solveLogic(p: Shape, level = LOOKAHEAD): { solved: boolean; rects: Rect[]; lookaheads: number; open: number } {
  const m = model(p);
  const live = startLive(m);
  const fail = { solved: false, rects: [], lookaheads: 0, open: 0 };
  if (m.at.length === 0 || !propagate(m, live, level)) return fail;
  const open = live.reduce((sum, flags) => sum + count(flags) - 1, 0);
  fail.open = open;
  let lookaheads = 0;
  // Goes round the numbers until a whole round rules nothing out.
  for (let k = 0, quiet = 0; level >= LOOKAHEAD && quiet < m.at.length; k = (k + 1) % m.at.length, quiet++) {
    if (count(live[k]) === 1) continue;
    for (let j = 0; j < live[k].length; j++) {
      if (!live[k][j] || count(live[k]) === 1) continue;
      const trial = live.map((flags) => flags.slice());
      trial[k].fill(0);
      trial[k][j] = 1;
      if (propagate(m, trial)) continue;
      live[k][j] = 0;
      if (!propagate(m, live)) return { ...fail, lookaheads };
      lookaheads++;
      quiet = -1;
    }
  }
  if (!live.every((flags) => count(flags) === 1)) return { ...fail, lookaheads };
  const rects = chosen(m, live);
  return { solved: validate(p, rects), rects, lookaheads, open };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  const m = model(p);
  if (m.at.length === 0) return 0;
  let total = 0;
  const go = (live: Live): void => {
    if (!propagate(m, live)) return;
    let best = -1;
    let fewest = Infinity;
    live.forEach((flags, k) => {
      const c = count(flags);
      if (c > 1 && c < fewest) [best, fewest] = [k, c];
    });
    if (best < 0) {
      if (validate(p, chosen(m, live))) total++;
      return;
    }
    for (let j = 0; j < live[best].length && total < limit; j++) {
      if (!live[best][j]) continue;
      const next = live.map((flags) => flags.slice());
      next[best].fill(0);
      next[best][j] = 1;
      go(next);
    }
  };
  go(startLive(m));
  return total;
}

/**
 * Random cut of the grid into rectangles of at most `maxArea` cells: the first free cell in reading order becomes
 * the top-left corner of a rectangle of random shape. Null if it leaves more than a couple of single cells.
 */
function partition(rng: Rng, n: number, maxArea: number): Rect[] | null {
  const used = new Uint8Array(n * n);
  const rects: Rect[] = [];
  let singles = 0;
  for (let i = 0; i < n * n; i++) {
    if (used[i]) continue;
    const [r, c] = [Math.floor(i / n), i % n];
    const shapes: [number, number][] = [];
    let width = n - c;
    for (let h = 1; r + h <= n; h++) {
      let run = 0;
      while (run < width && !used[(r + h - 1) * n + c + run]) run++;
      width = run;
      if (width === 0) break;
      for (let w = 1; w <= width; w++) if (h * w <= maxArea) shapes.push([h, w]);
    }
    // Single cells and long thin strips are allowed but rare.
    const weights = shapes.map(([h, w]) => (h * w === 1 ? 0.04 : Math.min(h, w) === 1 && h * w > 4 ? 0.3 : 1));
    let roll = rng() * weights.reduce((a, b) => a + b, 0);
    let pick = shapes.length - 1;
    for (let k = 0; k < shapes.length; k++) {
      if ((roll -= weights[k]) < 0) {
        pick = k;
        break;
      }
    }
    const [h, w] = shapes[pick];
    if (h * w === 1 && ++singles > Math.floor(n / 4)) return null;
    const rect: Rect = [r, c, r + h - 1, c + w - 1];
    for (const j of cellsOf(rect, n)) used[j] = 1;
    rects.push(rect);
  }
  return rects;
}

/** The puzzle for a cut of the grid with each rectangle's number on the given cell of it. */
function withClues(n: number, rects: Rect[], spots: number[], variant: string, seed: number): ShikakuPuzzle {
  const clues = new Array<number>(n * n).fill(0);
  rects.forEach((rect, k) => (clues[cellsOf(rect, n)[spots[k]]] = area(rect)));
  return { size: n, clues, rects, variant, seed };
}

/** What a difficulty asks of a layout: how good it is (higher is harder, -1 if the solver can't finish it), and what is enough. */
interface Level {
  score(p: ShikakuPuzzle): number;
  enough(size: string): number;
  /** Numbers moved inside their rectangles to raise the score, per cut of the grid. */
  moves: number;
}

/** Hard, by size: the rectangles lookahead should have to rule out. */
export const HARD_LOOKAHEADS: Record<string, number> = { '6': 2, '8': 3, '10': 4 };

const LEVELS: Record<Difficulty, Level> = {
  // Easy: placing rectangles and looking at what each cell can be reached from is enough.
  e: { score: (p) => (solveLogic(p, REACH).solved ? 0 : -1), enough: () => 0, moves: 0 },
  // Medium: those two get stuck (with `open` rectangles undecided), and overlaps finish it.
  '': {
    score: (p) => (solveLogic(p, OVERLAP).solved ? solveLogic(p, REACH).open : -1),
    enough: () => 1,
    moves: 300,
  },
  // Hard: overlaps get stuck too, and lookahead has to rule rectangles out.
  h: {
    score: (p) => {
      const res = solveLogic(p);
      return res.solved ? res.lookaheads + Math.min(res.open, 99) / 100 : -1;
    },
    enough: (size) => HARD_LOOKAHEADS[size],
    moves: 400,
  },
};
/** Cuts of the grid tried before settling for the best layout seen. */
const CUTS = 12;

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * The grid is cut at random and each rectangle's number put on a random cell of it. Easy takes the first layout the
 * two simplest techniques solve. Medium and Hard then move numbers around inside their rectangles, keeping the moves
 * that make the simpler techniques get stuck more, until overlaps (Medium) or lookahead (Hard) are needed.
 */
export function generate(variant: string, seed: number): ShikakuPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const { size: n, maxArea } = SIZES.find((x) => x.id === size)!;
  const rng = mulberry32(seed);
  const id = size + difficulty;
  const level = LEVELS[difficulty];
  const enough = level.enough(size);
  let best: { p: ShikakuPuzzle; score: number } | null = null;
  for (let cuts = 0; ; ) {
    const rects = partition(rng, n, maxArea);
    if (!rects) continue;
    const spots = rects.map((rect) => randInt(rng, area(rect)));
    let p = withClues(n, rects, spots, id, seed);
    let score = level.score(p);
    if (score < 0) continue;
    for (let move = 0; move < level.moves && score < enough; move++) {
      const k = randInt(rng, rects.length);
      if (area(rects[k]) === 1) continue;
      const next = spots.slice();
      next[k] = randInt(rng, area(rects[k]));
      const q = withClues(n, rects, next, id, seed);
      const got = level.score(q);
      if (got < score) continue;
      spots[k] = next[k];
      [p, score] = [q, got];
    }
    if (!best || score > best.score) best = { p, score };
    // Out of cuts, it still goes on until a layout needs the technique of its difficulty at all.
    if (best.score >= enough || (++cuts >= CUTS && best.score >= Math.min(1, enough))) return best.p;
  }
}
