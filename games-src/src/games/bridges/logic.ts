/**
 * Bridges: numbered islands sit on a grid. Join them with horizontal or vertical bridges (one or two between a pair)
 * so that every island has exactly as many bridges as its number, bridges never cross each other or an island, and all
 * islands end up connected.
 */
import { splitVariant, withDifficulties, type Difficulty } from '../../core/difficulty';
import { bit, fixpoint, highest, isSingle, lowest, search, type Doms, type Propagator } from '../../core/csp';
import { mulberry32, randInt, shuffle, type Rng } from '../../core/rng';

export interface BridgesPuzzle {
  size: number;
  /** Island cells (row-major index), ascending. */
  cells: number[];
  /** Island numbers (1..8), parallel to `cells`. */
  numbers: number[];
  /** Possible bridges: pairs of island indices that face each other in a row or column with no island between. */
  edges: [number, number][];
  /** Bridges (0, 1 or 2) per edge. */
  solution: number[];
  variant: string;
  seed: number;
}

export const SIZES: { id: string; label: string }[] = [
  { id: '7', label: '7×7' },
  { id: '9', label: '9×9' },
  { id: '11', label: '11×11' },
];
export const VARIANTS = withDifficulties(SIZES);
export const DEFAULT_VARIANT = '9';

/** Pairs of facing islands (index into `cells`) in a size × size grid. */
export function edgesOf(size: number, cells: number[]): [number, number][] {
  const at = new Map(cells.map((c, k) => [c, k]));
  const out: [number, number][] = [];
  cells.forEach((cell, k) => {
    const r = Math.floor(cell / size);
    const c = cell % size;
    for (let cc = c + 1; cc < size; cc++) {
      const other = at.get(r * size + cc);
      if (other !== undefined) {
        out.push([k, other]);
        break;
      }
    }
    for (let rr = r + 1; rr < size; rr++) {
      const other = at.get(rr * size + c);
      if (other !== undefined) {
        out.push([k, other]);
        break;
      }
    }
  });
  return out;
}

/** Whether two edges cross (one horizontal, one vertical, meeting strictly inside both). */
export function crosses(size: number, cells: number[], a: [number, number], b: [number, number]): boolean {
  const pos = (k: number) => [Math.floor(cells[k] / size), cells[k] % size];
  const [[ar1, ac1], [ar2, ac2]] = [pos(a[0]), pos(a[1])];
  const [[br1, bc1], [br2, bc2]] = [pos(b[0]), pos(b[1])];
  const aHoriz = ar1 === ar2;
  const bHoriz = br1 === br2;
  if (aHoriz === bHoriz) return false;
  const [h, v] = aHoriz ? [[ar1, ac1, ac2], [bc1, br1, br2]] : [[br1, bc1, bc2], [ac1, ar1, ar2]];
  const [row, c1, c2] = h;
  const [col, r1, r2] = v;
  return col > Math.min(c1, c2) && col < Math.max(c1, c2) && row > Math.min(r1, r2) && row < Math.max(r1, r2);
}

type Shape = Pick<BridgesPuzzle, 'size' | 'cells' | 'numbers' | 'edges'>;

/**
 * Technique levels reported by `solveLogic`, simplest first: an island whose number settles all its bridges at once
 * (and crossings); an island whose number only says "at least one bridge this way"; a group of joined islands with a
 * single way out, which it must use; a bridge that would complete a group of islands and cut it off from the rest.
 */
export const SETTLED = 0;
export const AT_LEAST = 1;
export const ONE_EXIT = 2;
export const CUT_OFF = 3;

/**
 * The deductions by technique level. `simple` is run to exhaustion; each of the others makes the first deduction it
 * finds, so that calls can be counted.
 */
function techniques(p: Shape): { simple: Propagator[]; atLeast: Propagator; oneExit: Propagator; cutOff: Propagator } {
  const count = p.cells.length;
  const incident: number[][] = Array.from({ length: count }, () => []);
  p.edges.forEach(([a, b], e) => {
    incident[a].push(e);
    incident[b].push(e);
  });
  // Each island's bridges add up to its number. A bridge never takes more than the island has left; it takes at
  // least what the other directions can't (when `partial` is off, only if that settles every direction at once).
  const island =
    (k: number, partial: boolean): Propagator =>
    (d) => {
      const want = p.numbers[k];
      let lo = 0;
      let hi = 0;
      for (const e of incident[k]) {
        lo += lowest(d[e]);
        hi += highest(d[e]);
      }
      if (lo > want || hi < want) return false;
      for (const e of incident[k]) {
        const max = want - (lo - lowest(d[e]));
        for (let v = max + 1; v <= 2; v++) d[e] &= ~bit(v);
      }
      if (!partial && hi !== want) return true;
      for (const e of incident[k]) {
        const min = want - (hi - highest(d[e]));
        for (let v = 0; v < min; v++) d[e] &= ~bit(v);
      }
      return true;
    };
  // Crossing bridges exclude each other.
  const pairs: [number, number][] = [];
  for (let e = 0; e < p.edges.length; e++) {
    for (let f = e + 1; f < p.edges.length; f++) if (crosses(p.size, p.cells, p.edges[e], p.edges[f])) pairs.push([e, f]);
  }
  const crossing: Propagator = (d) => {
    for (const [e, f] of pairs) {
      if (!(d[e] & 1)) d[f] &= 1;
      if (!(d[f] & 1)) d[e] &= 1;
    }
    return true;
  };
  const atLeast: Propagator = (d) => {
    for (let k = 0; k < count; k++) {
      const before = incident[k].map((e) => d[e]);
      if (!island(k, true)(d)) return false;
      if (incident[k].some((e, i) => d[e] !== before[i])) break;
    }
    return true;
  };
  /** Groups of islands joined by bridges that are certain: the group of each island, and how many groups there are. */
  const groups = (d: Doms): { group: number[]; total: number } => {
    const parent = Array.from({ length: count }, (_, k) => k);
    const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    p.edges.forEach(([a, b], e) => {
      if (!(d[e] & 1)) parent[find(a)] = find(b);
    });
    const group = parent.map((_, k) => find(k));
    return { group, total: new Set(group).size };
  };
  // Islands must end up in one group: a group with no way out of it is a dead end, one way out is forced.
  const oneExit: Propagator = (d) => {
    const { group, total } = groups(d);
    if (total === 1) return true;
    const exits = new Map<number, number[]>();
    p.edges.forEach(([a, b], e) => {
      if (d[e] === 1 || group[a] === group[b]) return;
      for (const g of [group[a], group[b]]) {
        if (!exits.has(g)) exits.set(g, []);
        exits.get(g)!.push(e);
      }
    });
    for (const g of new Set(group)) {
      const out = exits.get(g) ?? [];
      if (out.length === 0) return false;
      if (out.length === 1 && d[out[0]] & 1) {
        d[out[0]] &= ~1;
        break;
      }
    }
    return true;
  };
  // A bridge that would use up everything its group (or the two groups it joins) still needs would leave those
  // islands complete and cut off from the others.
  const cutOff: Propagator = (d) => {
    const { group, total } = groups(d);
    if (total === 1) return true;
    const size = new Array<number>(count).fill(0);
    const need = new Array<number>(count).fill(0);
    group.forEach((g, k) => {
      size[g]++;
      need[g] += p.numbers[k] - incident[k].reduce((sum, e) => sum + lowest(d[e]), 0);
    });
    for (let e = 0; e < p.edges.length; e++) {
      const [ga, gb] = [group[p.edges[e][0]], group[p.edges[e][1]]];
      for (let v = lowest(d[e]) + 1; v <= highest(d[e]); v++) {
        const extra = v - lowest(d[e]);
        const closes = ga === gb ? need[ga] === 2 * extra : need[ga] === extra && need[gb] === extra;
        if (d[e] & bit(v) && closes && (ga === gb ? size[ga] : size[ga] + size[gb]) < count) {
          d[e] &= ~bit(v);
          return true;
        }
      }
    }
    return true;
  };
  return { simple: [...p.cells.map((_, k) => island(k, false)), crossing], atLeast, oneExit, cutOff };
}

const startDoms = (p: Shape): Doms => new Uint32Array(p.edges.length).fill(7);

/** Checks that `bridges` (a count per edge) is a complete, valid solution. */
export function validate(p: Shape, bridges: number[]): boolean {
  const count = p.cells.length;
  if (bridges.length !== p.edges.length || bridges.some((v) => !Number.isInteger(v) || v < 0 || v > 2)) return false;
  const degree = new Array<number>(count).fill(0);
  p.edges.forEach(([a, b], e) => {
    degree[a] += bridges[e];
    degree[b] += bridges[e];
  });
  if (degree.some((dg, k) => dg !== p.numbers[k])) return false;
  const used = p.edges.flatMap((e, k) => (bridges[k] > 0 ? [e] : []));
  for (let i = 0; i < used.length; i++) {
    for (let j = i + 1; j < used.length; j++) if (crosses(p.size, p.cells, used[i], used[j])) return false;
  }
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length > 0) {
    const k = stack.pop()!;
    for (const [a, b] of used) {
      const other = a === k ? b : b === k ? a : -1;
      if (other >= 0 && !seen.has(other)) {
        seen.add(other);
        stack.push(other);
      }
    }
  }
  return seen.size === count;
}

/**
 * Human-style solver (no guessing): runs the techniques up to `maxLevel`, simplest first, going back to the simplest
 * after every deduction. `bridges` has the known bridge count per edge (-1 while undecided); `steps[level]` is how
 * many times that technique was needed because nothing simpler applied.
 */
export function solveLogic(p: Shape, maxLevel = CUT_OFF): { solved: boolean; bridges: number[]; steps: number[] } {
  const d = startDoms(p);
  const { simple, atLeast, oneExit, cutOff } = techniques(p);
  const harder = [atLeast, oneExit, cutOff].slice(0, maxLevel);
  const steps = [0, 0, 0, 0];
  let ok = true;
  while ((ok = fixpoint(d, simple)) && !d.every(isSingle)) {
    const before = d.slice();
    const used = harder.findIndex((technique) => !(ok = technique(d)) || d.some((m, e) => m !== before[e]));
    if (!ok || used < 0) break;
    steps[used + 1]++;
  }
  const known = Array.from(d, (m) => (isSingle(m) ? lowest(m) : -1));
  return { solved: ok && known.every((v) => v >= 0) && validate(p, known), bridges: known, steps };
}

/** Counts solutions (up to `limit`) by propagation plus backtracking. */
export function countSolutions(p: Shape, limit = 2): number {
  const { simple, atLeast, oneExit } = techniques(p);
  return search(startDoms(p), [...simple, atLeast, oneExit], (v) => validate(p, v), limit);
}

/** Grows a random connected island structure; returns island cells and bridge counts per (cell, cell) pair. */
function grow(rng: Rng, n: number, target: number): { cells: number[]; links: Map<string, number> } | null {
  const owner = new Int16Array(n * n).fill(-1); // island index
  const wire = new Uint8Array(n * n); // 1 = horizontal bridge, 2 = vertical bridge on this cell
  const cells: number[] = [randInt(rng, n * n)];
  owner[cells[0]] = 0;
  const links = new Map<string, number>();
  const key = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const touchesIsland = (r: number, c: number, skip: number) =>
    dirs.some(([dr, dc]) => {
      const rr = r + dr;
      const cc = c + dc;
      return rr >= 0 && rr < n && cc >= 0 && cc < n && owner[rr * n + cc] >= 0 && rr * n + cc !== skip;
    });
  for (let tries = 0; cells.length < target && tries < target * 60; tries++) {
    const from = randInt(rng, cells.length);
    const [dr, dc] = dirs[randInt(rng, 4)];
    const r0 = Math.floor(cells[from] / n);
    const c0 = cells[from] % n;
    const flag = dr === 0 ? 1 : 2;
    const options: number[] = [];
    for (let s = 1; ; s++) {
      const r = r0 + dr * s;
      const c = c0 + dc * s;
      if (r < 0 || r >= n || c < 0 || c >= n || owner[r * n + c] >= 0 || wire[r * n + c]) break;
      if (s >= 2 && !touchesIsland(r, c, -1)) options.push(s);
    }
    if (options.length === 0) continue;
    const s = options[randInt(rng, options.length)];
    const cell = (r0 + dr * s) * n + c0 + dc * s;
    for (let k = 1; k < s; k++) wire[(r0 + dr * k) * n + c0 + dc * k] = flag;
    owner[cell] = cells.length;
    links.set(key(cells[from], cell), rng() < 0.35 ? 2 : 1);
    cells.push(cell);
  }
  if (cells.length < target) return null;
  // Extra bridges between facing islands whose gap is still free.
  for (const a of shuffle(rng, cells.slice())) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r0 = Math.floor(a / n);
      const c0 = a % n;
      const flag = dr === 0 ? 1 : 2;
      for (let s = 1; ; s++) {
        const r = r0 + dr * s;
        const c = c0 + dc * s;
        if (r >= n || c >= n) break;
        const here = r * n + c;
        if (owner[here] >= 0) {
          const k = key(a, here);
          if (!links.has(k) && rng() < 0.3) {
            for (let m = 1; m < s; m++) wire[(r0 + dr * m) * n + c0 + dc * m] = flag;
            links.set(k, rng() < 0.3 ? 2 : 1);
          }
          break;
        }
        if (wire[here]) break;
      }
    }
  }
  return { cells, links };
}

/**
 * How much work a solve is, from the `steps` of `solveLogic`: every time no island's number settled its bridges
 * counts, and three times as much when only the "one group" rule got the solver going again.
 */
export const effort = (steps: number[]): number => steps[AT_LEAST] + 3 * (steps[ONE_EXIT] + steps[CUT_OFF]);

/** Effort a Hard puzzle of each size must reach, at least `HARD_JOINS` deductions of it from the "one group" rule. */
export const HARD_EFFORT: Record<number, number> = { 7: 9, 9: 12, 11: 15 };
export const HARD_JOINS = 2;

/** "At least one bridge" steps a Medium puzzle of each size must need, so that it is never just an Easy one. */
export const MEDIUM_STEPS: Record<number, number> = { 7: 1, 9: 2, 11: 2 };

interface Level {
  /** Smallest share of the cells that are islands (a layout may have up to 0.07 more). */
  density: number;
  /** Hardest technique a puzzle may need. */
  maxLevel: number;
  /** Whether a solvable layout with these `steps` is what the level asks for. */
  wanted: (steps: number[], n: number) => boolean;
  /** Which way the effort of the fallback leans when no layout is `wanted`: -1 = the least, 1 = the most. */
  lean: number;
}

/**
 * What each difficulty asks of a puzzle. Easy has fewer islands and at every step one whose number settles all its
 * bridges. Medium needs an "at least one bridge this way" step or two, and nothing beyond "one way out". Hard has more islands and needs the
 * "one group" rule several times, with numbers that settle little in between.
 */
const LEVELS: Record<Difficulty, Level> = {
  e: { density: 0.17, maxLevel: AT_LEAST, wanted: (steps) => effort(steps) === 0, lean: -1 },
  '': { density: 0.2, maxLevel: ONE_EXIT, wanted: (steps, n) => steps[AT_LEAST] >= MEDIUM_STEPS[n], lean: 1 },
  h: {
    density: 0.22,
    maxLevel: CUT_OFF,
    wanted: (steps, n) => steps[ONE_EXIT] + steps[CUT_OFF] >= HARD_JOINS && effort(steps) >= HARD_EFFORT[n],
    lean: 1,
  },
};
/** Layouts tried before settling for the best one seen. */
const ATTEMPTS = 3000;

/**
 * Generates a puzzle with a unique solution that `solveLogic` solves completely, graded by what the solve takes
 * (see `LEVELS`). The variant is a size followed by a difficulty suffix. Deterministic per (variant, seed).
 */
export function generate(variant: string, seed: number): BridgesPuzzle {
  const { size, difficulty } = splitVariant(variant, SIZES, DEFAULT_VARIANT);
  const n = Number(size);
  const level = LEVELS[difficulty];
  const rng = mulberry32(seed);
  let best: BridgesPuzzle | null = null;
  let bestEffort = 0;
  for (let attempt = 0; attempt < ATTEMPTS || !best; attempt++) {
    const target = Math.round(n * n * (level.density + 0.07 * rng()));
    const g = grow(rng, n, target);
    if (!g) continue;
    const order = g.cells.map((_, k) => k).sort((a, b) => g.cells[a] - g.cells[b]);
    const cells = order.map((k) => g.cells[k]);
    const edges = edgesOf(n, cells);
    const solution = edges.map(([a, b]) => g.links.get(cells[a] < cells[b] ? `${cells[a]}:${cells[b]}` : `${cells[b]}:${cells[a]}`) ?? 0);
    const numbers = cells.map(() => 0);
    edges.forEach(([a, b], e) => {
      numbers[a] += solution[e];
      numbers[b] += solution[e];
    });
    if (numbers.some((x) => x > 8)) continue;
    const p: BridgesPuzzle = { size: n, cells, numbers, edges, solution, variant: size + difficulty, seed };
    const { solved, steps } = solveLogic(p, level.maxLevel);
    const wanted = level.wanted(steps, n);
    if (!solved || (!wanted && best && (effort(steps) - bestEffort) * level.lean <= 0) || countSolutions(p) !== 1) continue;
    if (wanted) return p;
    [best, bestEffort] = [p, effort(steps)];
  }
  return best!;
}
