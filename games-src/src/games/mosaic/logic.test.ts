import { describe, expect, it } from 'vitest';
import { block, countSolutions, DEFAULT_VARIANT, generate, type MosaicPuzzle, SIZES, solveLogic, validate, VARIANTS } from './logic';

const puzzle = (n: number, clues: number[]): MosaicPuzzle => ({ size: n, clues, solution: [], variant: String(n), seed: 0 });
const none = (n: number) => new Array<number>(n * n).fill(-1);
const given = (p: MosaicPuzzle) => p.clues.filter((c) => c >= 0).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const SEEDS = Array.from({ length: 5 }, (_, k) => k + 1);
/** Generated puzzles are kept for the tests that compare difficulties. */
const made = new Map<string, MosaicPuzzle>();
const make = (id: string, seed: number): MosaicPuzzle => {
  const key = `${id}/${seed}`;
  if (!made.has(key)) made.set(key, generate(id, seed));
  return made.get(key)!;
};

describe('block', () => {
  it('covers the cell and its on-board neighbours', () => {
    expect(block(3, 4)).toHaveLength(9);
    expect(block(3, 0).sort()).toEqual([0, 1, 3, 4]);
    expect(block(4, 1).sort((a, b) => a - b)).toEqual([0, 1, 2, 4, 5, 6]);
  });
});

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('8', 42)).toEqual(generate('8', 42));
    expect(generate('8', 42).clues).not.toEqual(generate('8', 43).clues);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap(({ id }) => [`${id}e`, id, `${id}h`]));
    expect(VARIANTS.find((v) => v.id === '10h')?.label).toBe('10×10 Hard');
    expect(generate('6h', 3).variant).toBe('6h');
  });

  it('keeps the Medium puzzles from before there were difficulties', () => {
    expect(generate('6', 42).clues.map((c) => (c < 0 ? '.' : c)).join('')).toBe('......4..00.6....0.8........644.6...');
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (const seed of SEEDS) {
        const p = make(id, seed);
        const n = parseInt(id, 10);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(n);
        expect(p.clues).toHaveLength(n * n);
        expect(p.clues.every((c) => c >= -1 && c <= 9)).toBe(true);
        expect(given(p)).toBeGreaterThan(0);
        expect(given(p)).toBeLessThan(n * n * 0.6);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        expect(solveLogic(p)).toMatchObject({ solved: true, shaded: p.solution });
        // Easy never needs lookahead; Hard can't do without it.
        if (id.endsWith('e')) expect(solveLogic(p, false).solved).toBe(true);
        if (id.endsWith('h')) expect(solveLogic(p, false).solved).toBe(false);
      }
    }, 60_000);
  }

  for (const { id } of SIZES) {
    it(`size ${id}: Easy gives more numbers than Medium, Hard needs more lookahead`, () => {
      const numbers = (v: string) => sum(SEEDS.map((seed) => given(make(v, seed))));
      const lookaheads = (v: string) => sum(SEEDS.map((seed) => solveLogic(make(v, seed)).lookaheads));
      expect(numbers(`${id}e`)).toBeGreaterThan(1.2 * numbers(id));
      expect(lookaheads(`${id}h`)).toBeGreaterThan(lookaheads(id));
    }, 60_000);
  }
});

describe('validate', () => {
  // The centre block holds 4 shaded cells and the bottom-right corner block holds 2.
  const p = puzzle(3, [-1, -1, -1, -1, 4, -1, -1, -1, 2]);
  const shade = (cells: number[]) => Array.from({ length: 9 }, (_, i) => cells.includes(i));

  it('accepts a grid matching every number', () => {
    expect(validate(p, shade([0, 2, 4, 5]))).toBe(true);
    expect(validate(p, shade([0, 2, 4, 8]))).toBe(true);
  });

  it('rejects a grid where a block has the wrong count', () => {
    expect(validate(p, shade([0, 1, 2, 3]))).toBe(false);
    expect(validate(p, shade([0, 2, 4, 5, 8]))).toBe(false);
  });

  it('rejects a grid of the wrong size', () => {
    expect(validate(p, [true])).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('a 9 shades the whole block and a 0 clears it', () => {
    const nine = puzzle(3, [-1, -1, -1, -1, 9, -1, -1, -1, -1]);
    expect(solveLogic(nine, false)).toMatchObject({ solved: true, shaded: new Array(9).fill(true) });
    const zero = puzzle(3, [-1, -1, -1, -1, 0, -1, -1, -1, -1]);
    expect(solveLogic(zero, false)).toMatchObject({ solved: true, shaded: new Array(9).fill(false) });
  });

  it('combines overlapping numbers', () => {
    // 2×2 board: the corner numbers 3 and 1 see all four cells, which is impossible; 2 and 2 is ambiguous.
    expect(countSolutions(puzzle(2, [3, 1, -1, -1]))).toBe(0);
    expect(countSolutions(puzzle(2, [2, -1, -1, -1]))).toBe(2);
    expect(solveLogic(puzzle(2, [2, -1, -1, -1])).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle(2, [5, -1, -1, -1]))).toBe(0);
    expect(countSolutions(puzzle(2, none(2)))).toBeGreaterThanOrEqual(2);
  });
});
