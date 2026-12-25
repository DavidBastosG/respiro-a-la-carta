import { describe, expect, it } from 'vitest';
import {
  countSolutions, DEFAULT_VARIANT, generate, HARD, LOCKED, MAX_REGION, peersOf, regionCells, SINGLES, SIZES, solveLogic,
  type SuguruPuzzle, validate, VARIANTS,
} from './logic';

/** 3×3: a 2×2 block, a pair beside it and the bottom row. */
const REGIONS = [0, 0, 1, 0, 0, 1, 2, 2, 2];
const SOLUTION = [1, 3, 2, 2, 4, 1, 1, 3, 2];
const puzzle = (givens: number[], regions = REGIONS, size = 3): SuguruPuzzle => ({ size, regions, givens, solution: [], variant: String(size), seed: 0 });
const given = (p: SuguruPuzzle) => p.givens.filter(Boolean).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const SEEDS = Array.from({ length: 6 }, (_, k) => k + 1);
/** Generated puzzles are kept for the tests that compare difficulties. */
const made = new Map<string, SuguruPuzzle>();
const make = (id: string, seed: number): SuguruPuzzle => {
  const key = `${id}/${seed}`;
  if (!made.has(key)) made.set(key, generate(id, seed));
  return made.get(key)!;
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['5e', '5', '5h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('5', 42).regions).not.toEqual(generate('5', 43).regions);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap(({ id }) => [`${id}e`, id, `${id}h`]));
    expect(VARIANTS.find((v) => v.id === '8h')?.label).toBe('8×8 Hard');
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (const seed of SEEDS) {
        const p = make(id, seed);
        const n = parseInt(id, 10);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(n);
        expect(p.regions).toHaveLength(n * n);
        // Regions are numbered from 0 without gaps, connected, and of one to five cells.
        const groups = regionCells(p.regions);
        expect(groups.flat()).toHaveLength(n * n);
        for (const g of groups) {
          expect(g.length).toBeGreaterThanOrEqual(1);
          expect(g.length).toBeLessThanOrEqual(MAX_REGION);
          const seen = new Set([g[0]]);
          const stack = [g[0]];
          while (stack.length > 0) {
            const c = stack.pop()!;
            for (const j of [c % n ? c - 1 : -1, c % n < n - 1 ? c + 1 : -1, c - n, c + n]) {
              if (g.includes(j) && !seen.has(j)) (seen.add(j), stack.push(j));
            }
          }
          expect(seen.size).toBe(g.length);
        }
        expect(p.givens.every((g, i) => g === 0 || g === p.solution[i])).toBe(true);
        expect(given(p)).toBeLessThan(n * n * 0.5);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        expect(solveLogic(p)).toMatchObject({ solved: true, grid: p.solution });
        // Easy needs nothing beyond singles; Hard can't do without lookahead.
        if (id.endsWith('e')) expect(solveLogic(p, SINGLES).solved).toBe(true);
        if (id.endsWith('h')) expect(solveLogic(p, LOCKED).solved).toBe(false);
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
        // Singles are enough for Easy and not for Medium, which needs at most half the lookahead Hard starts at.
        expect(solveLogic(make(`${id}e`, seed), SINGLES).solved).toBe(true);
        expect(solveLogic(make(id, seed), SINGLES).solved).toBe(false);
        expect(solveLogic(make(id, seed)).lookaheads).toBeLessThanOrEqual(HARD[id] / 2);
        expect(solveLogic(make(`${id}h`, seed)).lookaheads).toBeGreaterThanOrEqual(HARD[id]);
      }
    }, 120_000);
  }
});

describe('validate', () => {
  it('accepts a valid grid', () => {
    expect(validate(puzzle(new Array(9).fill(0)), SOLUTION)).toBe(true);
  });

  it('rejects a number repeated in a region or too big for it', () => {
    expect(validate(puzzle(new Array(9).fill(0)), [1, 3, 2, 2, 4, 1, 1, 3, 1])).toBe(false);
    expect(validate(puzzle(new Array(9).fill(0)), [1, 3, 3, 2, 4, 1, 1, 3, 2])).toBe(false);
  });

  it('rejects equal numbers that touch, also diagonally and across regions', () => {
    // Two dominoes on a 2×2: every pair of cells touches, so the two 1s always do.
    expect(validate(puzzle([0, 0, 0, 0], [0, 0, 1, 1], 2), [1, 2, 2, 1])).toBe(false);
    expect(validate(puzzle(new Array(9).fill(0)), [1, 3, 1, 2, 4, 2, 1, 3, 2])).toBe(false);
  });

  it('rejects grids that contradict a given or have the wrong size', () => {
    expect(validate(puzzle([2, 0, 0, 0, 0, 0, 0, 0, 0]), SOLUTION)).toBe(false);
    expect(validate(puzzle(new Array(9).fill(0)), SOLUTION.slice(1))).toBe(false);
  });
});

describe('peersOf', () => {
  it('lists the rest of the region and the cells around', () => {
    const peers = peersOf(3, REGIONS);
    expect([...peers(0)].sort()).toEqual([1, 3, 4]);
    // The bottom-left cell: its row (the region) and the two cells above it.
    expect([...peers(6)].sort()).toEqual([3, 4, 7, 8]);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves the 3×3 from one number by singles', () => {
    // The centre touches every other cell, so the 4 can only be there; the top-middle cell touches both cells of the pair.
    const p = puzzle([0, 0, 0, 0, 0, 1, 0, 0, 0]);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p, SINGLES)).toMatchObject({ solved: true, grid: SOLUTION, lookaheads: 0 });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    // One region of four on a 2×2: any order of 1 to 4 will do.
    const p = puzzle([0, 0, 0, 0], [0, 0, 0, 0], 2);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle([0, 0, 0, 0], [0, 0, 1, 1], 2))).toBe(0);
    expect(solveLogic(puzzle([0, 0, 0, 0], [0, 0, 1, 1], 2)).solved).toBe(false);
  });
});
