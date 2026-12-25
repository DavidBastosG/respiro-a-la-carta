import { describe, expect, it } from 'vitest';
import { countSolutions, DEFAULT_VARIANT, type FillominoPuzzle, generate, HARD, MEDIUM, SIZES, solveLogic, validate, VARIANTS } from './logic';

const puzzle = (n: number, givens: number[], max = n): FillominoPuzzle => ({ size: n, maxValue: max, givens, solution: [], variant: String(n), seed: 0 });
const given = (p: FillominoPuzzle) => p.givens.filter(Boolean).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const SEEDS = Array.from({ length: 5 }, (_, k) => k + 1);
/** Generated puzzles are kept for the tests that compare difficulties. */
const made = new Map<string, FillominoPuzzle>();
const make = (id: string, seed: number): FillominoPuzzle => {
  const key = `${id}/${seed}`;
  if (!made.has(key)) made.set(key, generate(id, seed));
  return made.get(key)!;
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('5', 42)).toEqual(generate('5', 42));
    expect(generate('5', 42).solution).not.toEqual(generate('5', 43).solution);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap(({ id }) => [`${id}e`, id, `${id}h`]));
    expect(VARIANTS.find((v) => v.id === '8h')).toMatchObject({ label: '8×8 Hard', size: 8, max: 6 });
    expect(generate('5h', 3).variant).toBe('5h');
  });

  it('keeps the Medium puzzles from before there were difficulties', () => {
    expect(generate('5', 42).givens.join('')).toBe('0000100532200400503302003');
  });

  for (const { id, size, max } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (const seed of SEEDS) {
        const p = make(id, seed);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(size);
        expect(p.maxValue).toBe(max);
        expect(p.solution).toHaveLength(size * size);
        expect(p.solution.every((v) => v >= 1 && v <= max)).toBe(true);
        expect(p.givens.every((g, i) => g === 0 || g === p.solution[i])).toBe(true);
        // Some cells are left blank, but not all.
        expect(given(p)).toBeGreaterThan(0);
        expect(given(p)).toBeLessThan(size * size * 0.7);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        expect(solveLogic(p)).toMatchObject({ solved: true, grid: p.solution });
        // Easy never needs lookahead; Hard can't do without it.
        if (id.endsWith('e')) expect(solveLogic(p, false).solved).toBe(true);
        if (id.endsWith('h')) expect(solveLogic(p, false).solved).toBe(false);
      }
    }, 120_000);
  }

  for (const { id } of SIZES) {
    it(`size ${id}: Easy gives more numbers than Medium, Hard needs more lookahead`, () => {
      const numbers = (v: string) => sum(SEEDS.map((seed) => given(make(v, seed))));
      const lookaheads = (v: string) => sum(SEEDS.map((seed) => solveLogic(make(v, seed)).lookaheads));
      expect(numbers(`${id}e`)).toBeGreaterThan(numbers(id));
      expect(lookaheads(`${id}h`)).toBeGreaterThan(lookaheads(id));
    }, 120_000);

    it(`size ${id}: the levels don't overlap`, () => {
      for (const seed of SEEDS) {
        // Easy never needs lookahead; Medium does, far less often than Hard.
        expect(solveLogic(make(`${id}e`, seed), false).solved).toBe(true);
        expect(solveLogic(make(id, seed), false).solved).toBe(false);
        expect(solveLogic(make(id, seed)).lookaheads).toBeLessThanOrEqual(MEDIUM[id]);
        expect(solveLogic(make(`${id}h`, seed)).lookaheads).toBeGreaterThanOrEqual(HARD[id]);
      }
    }, 120_000);
  }
});

describe('validate', () => {
  const none = new Array(9).fill(0);

  it('accepts a valid 3×3 and rejects broken groups', () => {
    const good = [1, 2, 2, 3, 3, 3, 1, 2, 2];
    // groups: (0,0)=1 size 1; 2s at (0,1),(0,2) size 2; 3s at (1,0),(1,1),(1,2) size 3; (2,0)=1 size 1; 2s at (2,1),(2,2) size 2
    expect(validate(puzzle(3, none, 3), good)).toBe(true);
    expect(validate(puzzle(3, none, 3), [1, 2, 2, 3, 3, 3, 1, 2, 3])).toBe(false);
    expect(validate(puzzle(3, none, 3), [1, 2, 2, 3, 3, 3, 1, 1, 2])).toBe(false);
  });

  it('rejects grids that contradict a given or have the wrong size', () => {
    const good = [1, 2, 2, 3, 3, 3, 1, 2, 2];
    expect(validate(puzzle(3, [2, 0, 0, 0, 0, 0, 0, 0, 0], 3), good)).toBe(false);
    expect(validate(puzzle(3, none, 3), good.slice(1))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('a closed group leaves its neighbours alone, and a short group must grow', () => {
    // 3×3 with a 1 in the corner: its neighbours can't be 1; the 3 in the centre needs two more cells.
    const p = puzzle(3, [1, 0, 0, 0, 3, 0, 0, 0, 0], 3);
    const { grid } = solveLogic(p);
    expect(grid[0]).toBe(1);
    expect(grid[1]).not.toBe(1);
  });

  it('solves a stored puzzle', () => {
    const solution = [1, 2, 2, 3, 3, 3, 1, 2, 2];
    const p = puzzle(3, [1, 0, 2, 3, 0, 0, 1, 0, 2], 3);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toMatchObject({ solved: true, grid: solution });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = puzzle(3, new Array(9).fill(0), 3);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    // Two adjacent givens of 1 would form a group of two.
    expect(countSolutions(puzzle(3, [1, 1, 0, 0, 0, 0, 0, 0, 0], 3))).toBe(0);
  });
});
