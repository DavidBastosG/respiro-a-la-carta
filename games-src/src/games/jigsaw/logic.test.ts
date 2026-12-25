import { describe, expect, it } from 'vitest';
import { countSolutions, DEFAULT_VARIANT, generate, groupsOf, HARD, type JigsawPuzzle, LOCKED, SINGLES, SIZES, solveLogic, validate, VARIANTS } from './logic';

/** 4×4 with ordinary 2×2 boxes as regions, and a cyclic-Latin solution. */
const BOXES = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
const SOLUTION = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
const puzzle = (givens: number[]): JigsawPuzzle => ({ size: 4, regions: BOXES, givens, solution: SOLUTION, variant: '4', seed: 0 });
const given = (p: JigsawPuzzle) => p.givens.filter(Boolean).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const SEEDS = Array.from({ length: 8 }, (_, k) => k + 1);
/** Generated puzzles are kept for the tests that compare difficulties. */
const made = new Map<string, JigsawPuzzle>();
const make = (id: string, seed: number): JigsawPuzzle => {
  const key = `${id}/${seed}`;
  if (!made.has(key)) made.set(key, generate(id, seed));
  return made.get(key)!;
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('6', 42)).toEqual(generate('6', 42));
    expect(generate('6', 42).regions).not.toEqual(generate('6', 43).regions);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap(({ id }) => [`${id}e`, id, `${id}h`]));
    expect(VARIANTS.find((v) => v.id === '9h')?.label).toBe('9×9 Hard');
    expect(generate('5h', 3).variant).toBe('5h');
  });

  // Pins one puzzle, so a change to what a seed gives is a choice and not an accident.
  it('makes the same Medium puzzle for a seed as it did', () => {
    const p = generate('6', 42);
    expect(p.regions.join('')).toBe('322221332211333411444415000455000555');
    expect(p.givens.join('')).toBe('005000500000000002002100000010300600');
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (const seed of SEEDS) {
        const p = make(id, seed);
        const n = parseInt(id, 10);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(n);
        expect(p.regions).toHaveLength(n * n);
        // n regions of n cells each.
        for (let g = 0; g < n; g++) expect(p.regions.filter((r) => r === g)).toHaveLength(n);
        expect(p.givens.every((g, i) => g === 0 || g === p.solution[i])).toBe(true);
        expect(p.givens.some((g) => g === 0)).toBe(true);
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
    it(`size ${id}: Easy gives more digits than Medium, Hard needs more lookahead`, () => {
      const digits = (v: string) => sum(SEEDS.map((seed) => given(make(v, seed))));
      const lookaheads = (v: string) => sum(SEEDS.map((seed) => solveLogic(make(v, seed)).lookaheads));
      expect(digits(`${id}e`)).toBeGreaterThan(1.2 * digits(id));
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

describe('groupsOf', () => {
  it('lists rows, columns and regions', () => {
    const groups = groupsOf(4, BOXES);
    expect(groups).toHaveLength(12);
    expect(groups[0]).toEqual([0, 1, 2, 3]);
    expect(groups[1]).toEqual([0, 4, 8, 12]);
    expect(groups.some((g) => g.slice().sort((a, b) => a - b).join() === '0,1,4,5')).toBe(true);
  });
});

describe('validate', () => {
  it('accepts the solution', () => {
    expect(validate(puzzle(new Array(16).fill(0)), SOLUTION)).toBe(true);
  });

  it('rejects a repeat in a row, column or region', () => {
    const rowClash = SOLUTION.slice();
    rowClash[1] = 1;
    expect(validate(puzzle(new Array(16).fill(0)), rowClash)).toBe(false);
    // Rows and columns are fine here but the top-left region repeats a digit.
    const other = [1, 2, 3, 4, 2, 1, 4, 3, 3, 4, 1, 2, 4, 3, 2, 1].slice();
    other[5] = 2;
    expect(validate(puzzle(new Array(16).fill(0)), other)).toBe(false);
  });

  it('rejects a grid that contradicts a given or has the wrong size', () => {
    expect(validate(puzzle([2, ...new Array(15).fill(0)]), SOLUTION)).toBe(false);
    expect(validate(puzzle(new Array(16).fill(0)), SOLUTION.slice(1))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('fills in cells with only one candidate', () => {
    const givens = SOLUTION.map((v, i) => ([0, 1, 5].includes(i) ? 0 : v));
    expect(countSolutions(puzzle(givens))).toBe(1);
    expect(solveLogic(puzzle(givens), SINGLES)).toMatchObject({ solved: true, grid: SOLUTION, lookaheads: 0 });
  });

  it('each technique level solves puzzles the one below can’t', () => {
    const medium = SEEDS.map((seed) => make('7', seed));
    expect(medium.some((p) => !solveLogic(p, SINGLES).solved && solveLogic(p, LOCKED).solved)).toBe(true);
    expect(medium.some((p) => !solveLogic(p, LOCKED).solved)).toBe(true);
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = puzzle(new Array(16).fill(0));
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p, LOCKED).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle([1, 1, ...new Array(14).fill(0)]))).toBe(0);
  });
});
