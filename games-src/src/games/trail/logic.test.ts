import { describe, expect, it } from 'vitest';
import { edgeCells, edgeCount } from '../masyu/logic';
import { countSolutions, DEFAULT_VARIANT, generate, HARD, pathOf, pieceErrors, SIZES, solveLogic, type TrailPuzzle, validate, VARIANTS } from './logic';

/** Links drawn along a path of cells. */
const linksFrom = (n: number, path: number[]): boolean[] => {
  const links = new Array<boolean>(edgeCount(n)).fill(false);
  for (let k = 1; k < path.length; k++) {
    const e = links.findIndex((_, i) => edgeCells(n, i).slice().sort().join() === [path[k - 1], path[k]].sort().join());
    links[e] = true;
  }
  return links;
};

const puzzle = (n: number, at: Record<number, number>): TrailPuzzle => ({
  size: n,
  marks: Array.from({ length: n * n }, (_, i) => at[i] ?? 0),
  count: Math.max(...Object.values(at)),
  path: [],
  links: [],
  variant: String(n),
  seed: 0,
});

// 3×3: 1 and 2 on the top corners, 3 in the middle, 4 on the bottom right. The path snakes row by row.
const P3 = puzzle(3, { 0: 1, 2: 2, 4: 3, 8: 4 });
const PATH_3 = [0, 1, 2, 5, 4, 3, 6, 7, 8];

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['5e', '5', '5h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('5', 42).path).not.toEqual(generate('5', 43).path);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap((s) => [`${s.id}e`, s.id, `${s.id}h`]));
    expect(VARIANTS.find((v) => v.id === '7h')?.label).toBe('7×7 Hard');
  });

  for (const { id: size } of SIZES) {
    it(`size ${size}: unique, logically solvable, consistent and of the right difficulty`, () => {
      const n = Number(size);
      // Numbers per puzzle at [Easy, Medium, Hard], and the lookaheads they need, added up over the seeds.
      const totals = ['e', '', 'h'].map((difficulty) => {
        let numbers = 0;
        let lookaheads = 0;
        for (let seed = 1; seed <= 8; seed++) {
          const p = generate(size + difficulty, seed);
          expect(p.size).toBe(n);
          expect(p.variant).toBe(size + difficulty);
          // The path visits every cell once, by steps to a cell next door.
          expect([...p.path].sort((a, b) => a - b)).toEqual(Array.from({ length: n * n }, (_, i) => i));
          for (let k = 1; k < p.path.length; k++) {
            const [a, b] = [p.path[k - 1], p.path[k]];
            expect(Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n))).toBe(1);
          }
          // The numbers run 1..count along it, from its first cell to its last.
          expect(p.path.map((c) => p.marks[c]).filter(Boolean)).toEqual(Array.from({ length: p.count }, (_, k) => k + 1));
          expect(p.marks[p.path[0]]).toBe(1);
          expect(p.marks[p.path[n * n - 1]]).toBe(p.count);
          expect(p.count).toBeLessThan(n * n * 0.6);
          expect(pathOf(p, p.links)).toEqual(p.path);
          expect(countSolutions(p)).toBe(1);
          const res = solveLogic(p);
          expect(res).toMatchObject({ solved: true, links: p.links });
          // Easy falls to the plain deductions; Hard can't do without lookahead.
          if (difficulty === 'e') expect(solveLogic(p, false)).toMatchObject({ solved: true, lookaheads: 0, open: 0 });
          if (difficulty === 'h') expect(solveLogic(p, false).solved).toBe(false);
          numbers += p.count;
          lookaheads += res.lookaheads;
        }
        return { numbers, lookaheads };
      });
      // Easy has the most numbers, and Hard leans on lookahead the most, about as often as it aims for.
      expect(totals[0].numbers).toBeGreaterThan(totals[1].numbers);
      expect(totals[2].lookaheads).toBeGreaterThan(totals[1].lookaheads);
      expect(totals[2].lookaheads).toBeGreaterThanOrEqual(8 * HARD[size].lookaheads * 0.75);
    }, 120_000);
  }
});

describe('validate', () => {
  it('accepts a path through every cell that takes the numbers in order', () => {
    expect(validate(P3, linksFrom(3, PATH_3))).toBe(true);
    expect(pathOf(P3, linksFrom(3, PATH_3))).toEqual(PATH_3);
  });

  it('rejects a path that misses cells', () => {
    expect(validate(P3, linksFrom(3, PATH_3.slice(0, 8)))).toBe(false);
  });

  it('rejects numbers out of order', () => {
    // Down the columns instead: the 3 in the middle comes before the 2.
    expect(validate(P3, linksFrom(3, [0, 3, 6, 7, 4, 1, 2, 5, 8]))).toBe(false);
  });

  it('rejects a path that does not end on the last number', () => {
    const p = puzzle(3, { 0: 1, 2: 2 });
    expect(validate(p, linksFrom(3, PATH_3))).toBe(false);
  });

  it('rejects branches and loops left beside the path', () => {
    const p = puzzle(4, { 0: 1, 3: 2 });
    const links = linksFrom(4, [0, 1, 2, 3]);
    for (const loop of [[4, 5, 9, 8, 4], [6, 7, 11, 10, 6]]) linksFrom(4, loop).forEach((on, e) => on && (links[e] = true));
    expect(validate(p, links)).toBe(false);
    const branch = linksFrom(3, PATH_3);
    linksFrom(3, [1, 4]).forEach((on, e) => on && (branch[e] = true));
    expect(validate(P3, branch)).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('counts one solution for the 3×3 and finds it', () => {
    expect(countSolutions(P3)).toBe(1);
    expect(solveLogic(P3)).toMatchObject({ solved: true, links: linksFrom(3, PATH_3) });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    // From corner to opposite corner of a 3×3 with nothing in between: along the rows or down the columns.
    const p = puzzle(3, { 0: 1, 8: 2 });
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    // A path over the nine cells of a 3×3 that starts on a corner can't end next to it.
    expect(countSolutions(puzzle(3, { 0: 1, 1: 2 }))).toBe(0);
    expect(solveLogic(puzzle(3, { 0: 1, 1: 2 })).solved).toBe(false);
  });
});

describe('pieceErrors', () => {
  const p = puzzle(4, { 0: 1, 4: 5, 5: 4, 7: 3, 9: 6, 15: 7 });
  const errors = (...paths: number[][]) => {
    const links = new Array<number>(edgeCount(4)).fill(0);
    for (const path of paths) linksFrom(4, path).forEach((on, e) => on && (links[e] = 1));
    return [...pieceErrors(p, links)].sort((a, b) => a - b);
  };
  it('accepts a loose piece whose numbers follow on, either way round', () => {
    expect(errors([4, 5, 6, 7])).toEqual([]);
    expect(errors([7, 6, 5, 4])).toEqual([]);
  });
  it('finds numbers that meet without following on', () => {
    expect(errors([4, 5, 9])).toEqual([5, 9]);
  });
  it('finds a closed loop, and leaves the piece joined to 1 alone', () => {
    expect(errors([10, 11, 15, 14, 10], [0, 1, 2, 3, 7])).toEqual([10, 11, 14, 15]);
  });
});
