import { describe, expect, it } from 'vitest';
import { edgeCount, hEdge, vEdge } from '../masyu/logic';
import {
  type BalancePuzzle, COUNT, countSolutions, DEFAULT_VARIANT, DIFF, EMPTY, generate, LINES, NONE, SAME, SIGNS, SIZES,
  solveLogic, TRIPLES, validate, VARIANTS,
} from './logic';

const E = EMPTY;
const puzzle = (n: number, givens: number[], signs: Record<number, number> = {}): BalancePuzzle => ({
  size: n,
  givens,
  signs: Array.from({ length: edgeCount(n) }, (_, e) => signs[e] ?? NONE),
  solution: [],
  variant: String(n),
  seed: 0,
});

// prettier-ignore
const SOLUTION_4 = [
  0, 0, 1, 1,
  1, 1, 0, 0,
  0, 1, 0, 1,
  1, 0, 1, 0,
];
const BLANK_4 = new Array(16).fill(E);
const shapes = (p: BalancePuzzle) => p.givens.filter((g) => g !== EMPTY).length;
const signs = (p: BalancePuzzle) => p.signs.filter((s) => s !== NONE).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const SEEDS = Array.from({ length: 8 }, (_, k) => k + 1);
/** Generated puzzles are kept for the tests that compare difficulties. */
const made = new Map<string, BalancePuzzle>();
const make = (id: string, seed: number): BalancePuzzle => {
  const key = `${id}/${seed}`;
  if (!made.has(key)) made.set(key, generate(id, seed));
  return made.get(key)!;
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['6e', '6', '6h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('6', 42).solution).not.toEqual(generate('6', 43).solution);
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
        expect(p.givens).toHaveLength(n * n);
        expect(p.signs).toHaveLength(edgeCount(n));
        expect(p.givens.every((g, i) => g === EMPTY || g === p.solution[i])).toBe(true);
        expect(p.signs.every((s) => s === NONE || s === SAME || s === DIFF)).toBe(true);
        // Mostly empty, and there are signs to go by.
        expect(shapes(p)).toBeLessThan(n * n * 0.4);
        expect(signs(p)).toBeGreaterThan(0);
        expect(validate(p, p.solution)).toBe(true);
        expect(countSolutions(p)).toBe(1);
        const res = solveLogic(p);
        expect(res).toMatchObject({ solved: true, grid: p.solution });
        // Easy never has to think about a whole line; Medium and Hard do.
        if (id.endsWith('e')) expect(solveLogic(p, COUNT).solved).toBe(true);
        else expect(res.steps[LINES]).toBeGreaterThan(0);
        if (id === '6') expect(res.steps[LINES]).toBeLessThanOrEqual(3);
      }
    }, 120_000);
  }

  for (const { id } of SIZES) {
    it(`size ${id}: Easy gives more clues than Medium, Hard thinks about whole lines more often`, () => {
      const clues = (v: string) => sum(SEEDS.map((seed) => shapes(make(v, seed)) + signs(make(v, seed))));
      const lines = (v: string) => sum(SEEDS.map((seed) => solveLogic(make(v, seed)).steps[LINES]));
      expect(clues(`${id}e`)).toBeGreaterThan(clues(id));
      expect(lines(`${id}h`)).toBeGreaterThan(lines(id) * 1.3);
    }, 120_000);
  }
});

describe('validate', () => {
  it('accepts a valid grid', () => {
    expect(validate(puzzle(4, BLANK_4), SOLUTION_4)).toBe(true);
  });

  it('rejects unbalanced lines and three in a row', () => {
    const unbalanced = [...SOLUTION_4];
    unbalanced[0] = 1;
    expect(validate(puzzle(4, BLANK_4), unbalanced)).toBe(false);
    // 6×6 rows that are balanced but start with three equal shapes.
    const row = [0, 0, 0, 1, 1, 1];
    const flipped = row.map((v) => 1 - v);
    expect(validate(puzzle(6, new Array(36).fill(E)), [row, flipped, row, flipped, row, flipped].flat())).toBe(false);
  });

  it('checks the signs', () => {
    // Cells 0 and 1 are equal in the solution, and cells 0 and 4 different.
    expect(validate(puzzle(4, BLANK_4, { [hEdge(4, 0, 0)]: SAME, [vEdge(4, 0, 0)]: DIFF }), SOLUTION_4)).toBe(true);
    expect(validate(puzzle(4, BLANK_4, { [hEdge(4, 0, 0)]: DIFF }), SOLUTION_4)).toBe(false);
    expect(validate(puzzle(4, BLANK_4, { [vEdge(4, 0, 0)]: SAME }), SOLUTION_4)).toBe(false);
  });

  it('rejects grids that contradict a given or are incomplete', () => {
    const givens = [...BLANK_4];
    givens[0] = 1;
    expect(validate(puzzle(4, givens), SOLUTION_4)).toBe(false);
    expect(validate(puzzle(4, BLANK_4), SOLUTION_4.map((v, i) => (i === 5 ? E : v)))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('copies a shape across a sign', () => {
    const givens = [...BLANK_4];
    givens[0] = 0;
    const res = solveLogic(puzzle(4, givens, { [hEdge(4, 0, 0)]: SAME, [vEdge(4, 0, 0)]: DIFF }), SIGNS);
    expect(res.grid[1]).toBe(0);
    expect(res.grid[4]).toBe(1);
    expect(res.steps[SIGNS]).toBe(1);
  });

  it('closes two equal shapes and fills a line that has its half', () => {
    // Top row 0 0 . . : no three in a row gives the third cell, counting the fourth.
    const givens = [...BLANK_4];
    givens[0] = givens[1] = 0;
    expect(solveLogic(puzzle(4, givens), TRIPLES).grid.slice(0, 4)).toEqual([0, 0, 1, E]);
    expect(solveLogic(puzzle(4, givens), COUNT).grid.slice(0, 4)).toEqual([0, 0, 1, 1]);
  });

  it('thinks about a whole line when a sign joins two empty cells', () => {
    // A row of six starting with a shape, then an = pair: the pair can't repeat that shape.
    const givens = new Array(36).fill(E);
    givens[0] = 0;
    const p = puzzle(6, givens, { [hEdge(6, 0, 1)]: SAME });
    expect(solveLogic(p, COUNT).grid.slice(0, 3)).toEqual([0, E, E]);
    const res = solveLogic(p);
    expect(res.grid.slice(0, 4)).toEqual([0, 1, 1, 0]);
    expect(res.steps[LINES]).toBeGreaterThan(0);
  });

  it('solves a stored puzzle', () => {
    // prettier-ignore
    const givens = [
      E, E, 1, 1,
      E, E, E, E,
      0, E, E, E,
      E, E, E, E,
    ];
    const p = puzzle(4, givens, { [hEdge(4, 1, 2)]: SAME, [vEdge(4, 1, 3)]: DIFF, [hEdge(4, 2, 0)]: DIFF });
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toMatchObject({ solved: true, grid: SOLUTION_4 });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = puzzle(4, BLANK_4);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    // Two = signs in a row ask for three equal shapes.
    const p = puzzle(4, BLANK_4, { [hEdge(4, 0, 0)]: SAME, [hEdge(4, 0, 1)]: SAME });
    expect(countSolutions(p)).toBe(0);
    expect(solveLogic(p).solved).toBe(false);
  });
});
