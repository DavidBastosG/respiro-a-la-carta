/**
 * Trail: draw one path that visits every cell of the grid exactly once, stepping between cells side by side. It
 * starts on 1, ends on the highest number and passes the numbers in between in order.
 */
import { ANY, countBetween, deduce, NO, search, YES, type Doms, type Propagator } from '../../core/csp';
import { splitVariant, withDifficulties } from '../../core/difficulty';
import { mulberry32, shuffle } from '../../core/rng';
import { cellEdges, edgeCells, edgeCount, hEdge, vEdge } from '../masyu/logic';
import { hamiltonianPath } from '../numberlink/logic';

export interface TrailPuzzle {
  size: number;
  /** Per cell: 0, or its number (1..count). */
  marks: number[];
  /** The highest number, where the path ends. */
  count: number;
  /** The cells in the order the path visits them. */
  path: number[];
  /** Per edge (horizontal first, see masyu `edgeCount`): true = the path runs along it. */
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

type Shape = Pick<TrailPuzzle, 'size' | 'marks' | 'count'>;

function propagators(p: Shape): Propagator[] {
  const n = p.size;
  const cells = n * n;
  const total = edgeCount(n);
  const ends = Array.from({ length: total }, (_, e) => edgeCells(n, e));
  const around = Array.from({ length: cells }, (_, i) => cellEdges(n, i).filter((e) => e >= 0));
  // The path passes through every cell, and stops only on the first and the last number.
  const props: Propagator[] = around.map((es, i) => countBetween(es, p.marks[i] === 1 || p.marks[i] === p.count ? 1 : 2));

  // The pieces of path drawn so far. A piece has its numbers in order; a line that would close a loop or join two
  // pieces whose numbers don't follow on from each other is out.
  const piece = new Int16Array(cells);
  const next: [number, number][] = Array.from({ length: cells }, () => [-1, -1]);
  /** Per piece, from its first end to its last: the numbers nearest each end, how many it has, and the ends. */
  const info: { from: number; to: number; first: number; last: number; marks: number }[] = [];
  props.push((d) => {
    for (const pair of next) pair[0] = pair[1] = -1;
    for (let e = 0; e < total; e++) {
      if (d[e] !== YES) continue;
      for (const [a, b] of [ends[e], [ends[e][1], ends[e][0]]]) {
        if (next[a][0] < 0) next[a][0] = b;
        else if (next[a][1] < 0) next[a][1] = b;
        else return false;
      }
    }
    piece.fill(-1);
    info.length = 0;
    for (let s = 0; s < cells; s++) {
      if (piece[s] >= 0 || next[s][1] >= 0) continue;
      // `s` is an end (or a cell on its own): walk to the other end.
      const at = { from: s, to: s, first: 0, last: 0, marks: 0 };
      let step = 0;
      let length = 0;
      for (let prev = -1, cur = s; cur >= 0; ) {
        piece[cur] = info.length;
        at.to = cur;
        length++;
        const m = p.marks[cur];
        if (m) {
          if (at.marks === 1) step = m - at.last;
          if (at.marks >= 1 && (m - at.last !== step || Math.abs(step) !== 1)) return false;
          if (!at.marks) at.first = m;
          at.last = m;
          at.marks++;
        }
        const to = next[cur][0] === prev ? next[cur][1] : next[cur][0];
        [prev, cur] = [cur, to];
      }
      // Both ends reached with cells left over.
      if (at.marks === p.count && length < cells) return false;
      info.push(at);
    }
    // What is left belongs to no piece with an end: a closed loop.
    if (piece.includes(-1)) return false;
    for (let e = 0; e < total; e++) {
      if (d[e] !== ANY) continue;
      const [a, b] = ends[e];
      const [A, B] = [info[piece[a]], info[piece[b]]];
      if (A === B) {
        d[e] = NO;
        continue;
      }
      // Lines into the middle of a piece are settled by the count of lines per cell.
      if ((a !== A.from && a !== A.to) || (b !== B.from && b !== B.to) || !A.marks || !B.marks) continue;
      const [nearA, farA] = a === A.to ? [A.last, A.first] : [A.first, A.last];
      const [nearB, farB] = b === B.from ? [B.first, B.last] : [B.last, B.first];
      const stepAB = nearB - nearA;
      const fits =
        Math.abs(stepAB) === 1 && nearA - farA === stepAB * (A.marks - 1) && farB - nearB === stepAB * (B.marks - 1);
      if (!fits) d[e] = NO;
    }
    return true;
  });
  return props;
}

const startDoms = (p: Shape): Doms => new Uint32Array(edgeCount(p.size)).fill(ANY);

/** The cells in the order the drawn `links` visit them, or null if they don't form a valid answer. */
export function pathOf(p: Shape, links: boolean[]): number[] | null {
  const n = p.size;
  if (links.length !== edgeCount(n)) return null;
  const nbrs = (i: number) => cellEdges(n, i).flatMap((e) => (e >= 0 && links[e] ? [edgeCells(n, e).find((c) => c !== i)!] : []));
  const path: number[] = [];
  const seen = new Uint8Array(n * n);
  let expect = 1;
  for (let prev = -1, cur = p.marks.indexOf(1); cur >= 0 && !seen[cur]; ) {
    seen[cur] = 1;
    path.push(cur);
    if (p.marks[cur] && p.marks[cur] !== expect++) return null;
    const around = nbrs(cur);
    if (around.length > 2) return null;
    const to = around.find((c) => c !== prev) ?? -1;
    [prev, cur] = [cur, to];
  }
  const last = path[path.length - 1];
  return path.length === n * n && p.marks[last] === p.count && nbrs(last).length === 1 ? path : null;
}

/** Checks that `links` (per edge) draws a valid complete answer. */
export function validate(p: Shape, links: boolean[]): boolean {
  return pathOf(p, links) !== null;
}

/**
 * Human-style solver (no guessing): every cell has its two lines (one on the first and last number), no closed loops,
 * numbers stay in order along every piece of path, plus one-step lookahead whenever those stall. `links` marks the
 * edges known to be part of the path; `lookaheads` and `open` say how much the lookahead had to do.
 */
export function solveLogic(p: Shape, lookahead = true): { solved: boolean; links: boolean[]; lookaheads: number; open: number } {
  const d = startDoms(p);
  const { ok, lookaheads, open } = deduce(d, propagators(p), lookahead);
  const links = Array.from(d, (m) => m === YES);
  return { solved: ok && d.every((m) => m === YES || m === NO) && validate(p, links), links, lookaheads, open };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  return search(startDoms(p), propagators(p), (v) => validate(p, v.map((x) => x === 1)), limit);
}

/** The puzzle for a path with numbers on the cells at the given positions along it (the two ends always among them). */
function withMarks(n: number, path: number[], spots: boolean[], variant: string, seed: number): TrailPuzzle {
  const marks = new Array<number>(n * n).fill(0);
  let count = 0;
  path.forEach((cell, k) => {
    if (spots[k] || k === 0 || k === n * n - 1) marks[cell] = ++count;
  });
  const links = new Array<boolean>(edgeCount(n)).fill(false);
  for (let k = 1; k < path.length; k++) {
    const first = Math.min(path[k], path[k - 1]);
    const [r, c] = [Math.floor(first / n), first % n];
    links[Math.abs(path[k] - path[k - 1]) === 1 ? hEdge(n, r, c) : vEdge(n, r, c)] = true;
  }
  return { size: n, marks, count, path, links, variant, seed };
}

/** Easy gets back one number for every three it can't do without. */
const EASY_SPARE = 1 / 3;
/** Hard, by size: the lookaheads a layout should need, and how many paths to try before settling for the best seen. */
export const HARD: Record<string, { lookaheads: number; tries: number }> = {
  '5': { lookaheads: 4, tries: 30 },
  '6': { lookaheads: 6, tries: 20 },
  '7': { lookaheads: 9, tries: 12 },
};

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely. Deterministic per (variant, seed).
 * A random path covers the grid with a number on every cell, and numbers are taken away in random order while the
 * solver still finishes: Easy without lookahead, and it gets a few of them back; Medium without and then, for the
 * numbers still there, with lookahead; Hard with lookahead from the start, and it keeps the path that needs it most.
 */
export function generate(variant: string, seed: number): TrailPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const rng = mulberry32(seed);
  const id = size + difficulty;
  let best: { p: TrailPuzzle; lookaheads: number } | null = null;
  for (let tries = 0; ; ) {
    const path = hamiltonianPath(rng, n);
    const spots = new Array<boolean>(n * n).fill(true);
    const inner = Array.from({ length: n * n - 2 }, (_, k) => k + 1);
    for (const lookahead of difficulty === 'e' ? [false] : difficulty === 'h' ? [true] : [false, true]) {
      for (const k of shuffle(rng, inner.slice())) {
        if (!spots[k]) continue;
        spots[k] = false;
        if (!solveLogic(withMarks(n, path, spots, id, seed), lookahead).solved) spots[k] = true;
      }
    }
    if (difficulty === 'e') {
      const gone = shuffle(rng, inner.filter((k) => !spots[k]));
      for (const k of gone.slice(0, Math.round((inner.length - gone.length) * EASY_SPARE))) spots[k] = true;
    }
    const p = withMarks(n, path, spots, id, seed);
    if (difficulty !== 'h') return p;
    const { lookaheads } = solveLogic(p);
    if (!best || lookaheads > best.lookaheads) best = { p, lookaheads };
    // Out of tries, it still goes on until a path needs lookahead at all.
    if (best.lookaheads >= HARD[size].lookaheads || (++tries >= HARD[size].tries && best.lookaheads > 0)) return best.p;
  }
}

/**
 * What can already be told wrong in the pieces drawn apart from 1, whichever way they run: numbers that meet along a
 * piece without following on from each other, and every cell of a closed loop.
 */
export function pieceErrors({ size: n, marks }: Pick<TrailPuzzle, 'size' | 'marks'>, links: number[]): Set<number> {
  const out = new Set<number>();
  const joined = marks.map((_, i) => cellEdges(n, i).filter((e) => e >= 0 && links[e]).map((e) => edgeCells(n, e).find((c) => c !== i)!));
  const seen = new Set<number>();
  const follow = (start: number): number[] => {
    const piece = new Set([start]);
    for (const i of piece) for (const j of joined[i]) piece.add(j);
    piece.forEach((i) => seen.add(i));
    return [...piece];
  };
  // From the ends first, which gives the cells of a plain piece in order.
  const starts = joined.flatMap((js, i) => (js.length === 1 ? [i] : []));
  for (const start of starts) {
    if (seen.has(start)) continue;
    const piece = follow(start);
    if (piece.some((i) => joined[i].length > 2 || marks[i] === 1)) continue;
    const numbered = piece.filter((i) => marks[i]);
    numbered.slice(1).forEach((b, k) => {
      const a = numbered[k];
      if (Math.abs(marks[a] - marks[b]) !== 1) out.add(a).add(b);
    });
  }
  // What is left with lines and no end goes round.
  joined.forEach((js, i) => {
    if (!js.length || seen.has(i)) return;
    const piece = follow(i);
    if (piece.every((c) => joined[c].length === 2)) piece.forEach((c) => out.add(c));
  });
  return out;
}
