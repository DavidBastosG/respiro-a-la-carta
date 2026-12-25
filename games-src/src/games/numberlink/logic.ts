/**
 * Numberlink: connect every pair of equal numbers with a path along the grid. Paths never cross or share cells, and
 * together they cover every cell of the grid.
 */
import { ANY, countBetween, deduce, fixpoint, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';
import { cellEdges, edgeCells, edgeCount, hEdge, vEdge } from '../masyu/logic';

export interface NumberlinkPuzzle {
  size: number;
  /** Number of pairs. */
  pairs: number;
  /** Per cell: 0, or the pair number (1..pairs) of an endpoint. */
  ends: number[];
  /** Per cell: the pair number of the path through it (endpoints included). */
  solution: number[];
  /** Per edge (horizontal first, see masyu `edgeCount`): true = the path continues across it. */
  links: boolean[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '5', label: '5×5' },
  { id: '6', label: '6×6' },
  { id: '7', label: '7×7' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '6';

/** Ways of cutting one random path that are tried before drawing another: the path is the costly part. */
const CUTS_PER_PATH = 20;
/** Tries after which Easy stops insisting on a layout that needs no lookahead. */
const EASY_TRIES = 20_000;
/** Changes tried to make a layout harder, and the fewest lookaheads a Hard one should end up needing. */
const HARDEN_MOVES = 150;
export const hardLookaheads = (n: number): number => n - 3;
/**
 * Layouts after which Medium and Hard return the nearest one seen, so that the search is sure to end. At least one
 * layout in three reaches its level, so this is never expected to happen.
 */
const LAST_RESORT = 100;

type Shape = Pick<NumberlinkPuzzle, 'size' | 'pairs' | 'ends'>;

function propagators(p: Shape): Propagator[] {
  const n = p.size;
  const props: Propagator[] = [];
  for (let i = 0; i < n * n; i++) {
    props.push(countBetween(cellEdges(n, i).filter((e) => e >= 0), p.ends[i] ? 1 : 2));
  }
  const total = edgeCount(n);
  const ends = Array.from({ length: total }, (_, e) => edgeCells(n, e));
  // Partial paths: never close a loop, never join two different pairs.
  props.push((d) => {
    const parent = Array.from({ length: n * n }, (_, i) => i);
    const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    for (let e = 0; e < total; e++) if (d[e] === YES) parent[find(ends[e][0])] = find(ends[e][1]);
    const colour = new Int16Array(n * n);
    for (let i = 0; i < n * n; i++) {
      if (!p.ends[i]) continue;
      const r = find(i);
      if (colour[r] && colour[r] !== p.ends[i] && colour[r] > 0) return false;
      if (colour[r] === 0) colour[r] = p.ends[i];
    }
    for (let e = 0; e < total; e++) {
      if (d[e] !== ANY) continue;
      const [ra, rb] = [find(ends[e][0]), find(ends[e][1])];
      if (ra === rb) d[e] = NO;
      else if (colour[ra] && colour[rb] && colour[ra] !== colour[rb]) d[e] = NO;
    }
    return true;
  });
  return props;
}

const startDoms = (p: Shape): Doms => new Uint32Array(edgeCount(p.size)).fill(ANY);

/** The pair number of each cell's path for a drawn set of links, or null if they don't form a valid answer. */
export function coloursOf(p: Shape, links: boolean[]): number[] | null {
  const n = p.size;
  if (links.length !== edgeCount(n)) return null;
  const colours = new Array<number>(n * n).fill(0);
  const nbrs = (i: number) => cellEdges(n, i).flatMap((e) => (e >= 0 && links[e] ? [edgeCells(n, e).find((c) => c !== i)!] : []));
  for (let i = 0; i < n * n; i++) {
    if (nbrs(i).length !== (p.ends[i] ? 1 : 2)) return null;
  }
  for (let k = 1; k <= p.pairs; k++) {
    const [a, b] = p.ends.flatMap((x, i) => (x === k ? [i] : []));
    if (b === undefined) return null;
    let prev = -1;
    let cur = a;
    for (let steps = 0; steps <= n * n; steps++) {
      if (colours[cur]) return null;
      colours[cur] = k;
      if (cur === b) break;
      const next = nbrs(cur).find((c) => c !== prev);
      if (next === undefined) return null;
      [prev, cur] = [cur, next];
    }
    if (cur !== b) return null;
  }
  return colours.every(Boolean) ? colours : null;
}

/** Checks that `links` (per edge) draws a valid complete answer. */
export function validate(p: Shape, links: boolean[]): boolean {
  return coloursOf(p, links) !== null;
}

/**
 * Human-style solver (no guessing): every cell has its path's two neighbours, no closed loops, no joining different
 * pairs, plus one-step lookahead whenever those stall. `links` marks the edges known to be part of a path;
 * `lookaheads` and `open` say how much the lookahead had to do.
 */
export function solveLogic(
  p: Shape,
  lookahead = true,
): { solved: boolean; links: boolean[]; lookaheads: number; open: number } {
  const d = startDoms(p);
  const { ok, lookaheads, open } = deduce(d, propagators(p), lookahead);
  const links = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, links), links, lookaheads, open };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** A random Hamiltonian path of the n×n grid (snake path shuffled by "backbite" moves). */
export function hamiltonianPath(rng: Rng, n: number): number[] {
  let path: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  const near = (i: number) => {
    const [r, c] = [Math.floor(i / n), i % n];
    return [r > 0 ? i - n : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1].filter((x) => x >= 0);
  };
  for (let move = 0; move < n * n * 30; move++) {
    if (rng() < 0.5) path.reverse();
    const x = near(path[0])[randInt(rng, near(path[0]).length)];
    const j = path.indexOf(x);
    if (j > 1) path = [...path.slice(0, j).reverse(), ...path.slice(j)];
  }
  return path;
}

/** The puzzle whose paths are the pieces of `path` between the `cuts` (ascending positions along it). */
function cutPath(n: number, path: number[], cuts: number[], variant: string, seed: number): NumberlinkPuzzle {
  const bounds = [0, ...cuts, n * n];
  const solution = new Array<number>(n * n).fill(0);
  const ends = new Array<number>(n * n).fill(0);
  const links = new Array<boolean>(edgeCount(n)).fill(false);
  path.forEach((cell, m) => {
    const k = bounds.findIndex((b) => b > m);
    solution[cell] = k;
    if (m === bounds[k - 1] || m === bounds[k] - 1) ends[cell] = k;
    if (m > bounds[k - 1]) {
      const first = Math.min(cell, path[m - 1]);
      const [r, c] = [Math.floor(first / n), first % n];
      links[Math.abs(cell - path[m - 1]) === 1 ? hEdge(n, r, c) : vEdge(n, r, c)] = true;
    }
  });
  return { size: n, pairs: cuts.length + 1, ends, solution, links, variant, seed };
}

/** Steps after which `pathOf` gives up: only a large blob of one colour, which is no path yet, takes that many. */
const PATH_STEPS = 20_000;

/** A path between the two ends of `k` through every cell painted with that colour, or null when there is none. */
export function pathOf({ size: n, ends }: Shape, cells: number[], k: number): number[] | null {
  const total = cells.filter((v) => v === k).length;
  const from = ends.indexOf(k);
  const to = ends.lastIndexOf(k);
  const seen = new Set<number>();
  let steps = 0;
  const walk = (i: number): boolean => {
    if (cells[i] !== k || seen.has(i) || ++steps > PATH_STEPS) return false;
    if (i === to) return seen.size === total - 1;
    seen.add(i);
    const c = i % n;
    if (walk(i - n) || walk(i + n) || (c > 0 && walk(i - 1)) || (c < n - 1 && walk(i + 1))) return true;
    seen.delete(i);
    return false;
  };
  return walk(from) ? [...seen, to] : null;
}

/** Whether `cuts` leaves at least three pairs, and pieces of at least two cells. */
const cutsFit = (n: number, cuts: number[]): boolean =>
  cuts.length >= 2 && [...cuts, n * n].every((c, j) => c - (j ? cuts[j - 1] : 0) >= 2);

/** The cuts one change away from `cuts`: two neighbouring pieces joined into one, or a cut moved by one cell. */
function changes(n: number, cuts: number[]): number[][] {
  const moved = (k: number, by: number): number[] => cuts.map((c, j) => (j === k ? c + by : c));
  return cuts.flatMap((_, k) => [cuts.filter((_, j) => j !== k), moved(k, -1), moved(k, 1)]).filter((next) => cutsFit(n, next));
}

/**
 * Makes a solvable layout harder: joins two neighbouring pieces of the path into one, or moves a cut by one cell, and
 * keeps the change when the solver still finishes and needs lookahead at least as often, up to once per row.
 */
function harden(
  rng: Rng,
  path: number[],
  cuts: number[],
  base: NumberlinkPuzzle,
): { p: NumberlinkPuzzle; lookaheads: number } {
  const n = base.size;
  let p = base;
  let { lookaheads } = solveLogic(p);
  for (let move = 0; move < HARDEN_MOVES && lookaheads < n; move++) {
    const next = cuts.slice();
    const k = randInt(rng, next.length);
    if (rng() < 0.5) next.splice(k, 1);
    else next[k] += rng() < 0.5 ? 1 : -1;
    if (!cutsFit(n, next)) continue;
    const q = cutPath(n, path, next, p.variant, p.seed);
    const res = solveLogic(q);
    if (!res.solved || res.lookaheads < lookaheads || countSolutions(q) !== 1) continue;
    [cuts, p, lookaheads] = [next, q, res.lookaheads];
  }
  return { p, lookaheads };
}

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * Easy has more pairs and needs no lookahead. Medium needs it at least once and fewer than `hardLookaheads` times:
 * a layout that does as it is, or one that needs none with a single change that makes it so. Hard has pieces joined
 * and shifted again and again (see `harden`) and is kept when it needs lookahead at least `hardLookaheads` times.
 */
export function generate(variant: string, seed: number): NumberlinkPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  const target = hardLookaheads(n);
  const medium = (lookaheads: number): boolean => lookaheads >= 1 && lookaheads < target;
  let nearest: { p: NumberlinkPuzzle; lookaheads: number } | null = null;
  for (let tries = 0, layouts = 0; ; ) {
    const path = hamiltonianPath(rng, n);
    for (let k = 0; k < CUTS_PER_PATH; k++, tries++) {
      const pairs = Math.round(n * (difficulty === 'e' ? 1.4 + 0.2 * rng() : 0.9 + 0.5 * rng()));
      // Cut the path into `pairs` pieces of at least two cells.
      const cuts = shuffle(rng, Array.from({ length: n * n - 3 }, (_, i) => i + 2)).slice(0, pairs - 1).sort((a, b) => a - b);
      if (cuts.some((c, j) => j > 0 && c - cuts[j - 1] < 2)) continue;
      const p = cutPath(n, path, cuts, size + difficulty, seed);
      if (difficulty === 'e') {
        if (solveLogic(p, tries >= EASY_TRIES).solved && countSolutions(p) === 1) return p;
        continue;
      }
      // Cheap filter first: skip layouts the plain deductions barely dent before spending time on lookahead.
      const d = startDoms(p);
      if (!fixpoint(d, propagators(p)) || d.filter((m) => m === ANY).length > edgeCount(n) * 0.3) continue;
      const res = solveLogic(p);
      if (!res.solved || countSolutions(p) !== 1) continue;
      if (difficulty === 'h') {
        const hard = harden(rng, path, cuts, p);
        if (hard.lookaheads >= target) return hard.p;
        if (!nearest || hard.lookaheads > nearest.lookaheads) nearest = hard;
      } else {
        if (medium(res.lookaheads)) return p;
        if (res.lookaheads > 0) continue;
        for (const next of shuffle(rng, changes(n, cuts))) {
          const q = cutPath(n, path, next, p.variant, seed);
          const changed = solveLogic(q);
          if (changed.solved && medium(changed.lookaheads) && countSolutions(q) === 1) return q;
        }
        nearest ??= { p, lookaheads: 0 };
      }
      if (++layouts >= LAST_RESORT) return nearest.p;
    }
  }
}

/** A line between two neighbouring cells, as one number: twice the first of them, plus one when the other is below. */
export const joinOf = (a: number, b: number): number => Math.min(a, b) * 2 + (Math.abs(a - b) === 1 ? 0 : 1);
/** The two cells a join is between. */
export const joinCells = (n: number, join: number): [number, number] => [join >> 1, (join >> 1) + (join & 1 ? n : 1)];
/** Whether two cells share a side. */
export const adjacent = (n: number, a: number, b: number): boolean =>
  Math.abs(a - b) === n || (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n));

/** What the player has painted: a colour per cell, and the lines (see `joinOf`) that show the way each path goes. */
export interface Drawing {
  cells: number[];
  joins: number[];
}

/** Paints a cell (never one of the numbers), taking away the lines that no longer join two cells of one colour. */
export function paintCell({ size: n, ends }: Shape, d: Drawing, i: number, colour: number): Drawing {
  if (ends[i] || d.cells[i] === colour) return d;
  const cells = d.cells.map((v, j) => (j === i ? colour : v));
  return { cells, joins: d.joins.filter((e) => !joinCells(n, e).includes(i)) };
}

/**
 * Joins two neighbouring cells of one colour. A number has room for one line and any other cell for two; where
 * there is no room, the new line takes the place of one that doesn't lead back to a number, or else of the oldest.
 */
export function joinTo({ size: n, ends }: Shape, d: Drawing, a: number, b: number): Drawing {
  const join = joinOf(a, b);
  if (!adjacent(n, a, b) || !d.cells[a] || d.cells[a] !== d.cells[b] || d.joins.includes(join)) return d;
  let { joins } = d;
  const at = (i: number) => joins.filter((e) => joinCells(n, e).includes(i));
  const leadsToNumber = (i: number, first: number): boolean => {
    let [cell, via] = [i, first];
    for (let step = 0; step <= joins.length; step++) {
      cell = joinCells(n, via).find((c) => c !== cell)!;
      if (ends[cell]) return true;
      const next = at(cell).find((e) => e !== via);
      if (next === undefined) return false;
      via = next;
    }
    return false;
  };
  for (const i of [a, b]) {
    const mine = at(i);
    if (mine.length < (ends[i] ? 1 : 2)) continue;
    const drop = mine.find((e) => !leadsToNumber(i, e)) ?? mine[0];
    joins = joins.filter((e) => e !== drop);
  }
  return { cells: d.cells, joins: [...joins, join] };
}

/** The cells joined to a number of their colour by lines, the numbers included. */
function anchored({ size: n, ends }: Shape, d: Drawing): Set<number> {
  const seen = new Set(ends.flatMap((v, i) => (v ? [i] : [])));
  for (const i of seen) for (const e of d.joins) for (const c of joinCells(n, e)) if (c !== i && joinCells(n, e).includes(i)) seen.add(c);
  return seen;
}

/**
 * After drawing a path on to cell `at`: clears the cells of its colour that lines joined to a number in `before` and
 * no longer do in `after`, which is the old path that the new one replaces.
 */
export function clearReplaced(p: Shape, before: Drawing, after: Drawing, at: number): Drawing {
  if (before.joins.every((e) => after.joins.includes(e))) return after;
  const still = anchored(p, after);
  const old = [...anchored(p, before)].filter((i) => i !== at && !still.has(i) && before.cells[i] === after.cells[at]);
  return old.reduce((d, i) => paintCell(p, d, i, 0), after);
}
