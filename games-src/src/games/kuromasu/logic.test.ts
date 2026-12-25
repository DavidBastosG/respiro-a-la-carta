import { describe, expect, it } from 'vitest';
import { countSolutions, DEFAULT_VARIANT, generate, type KuromasuPuzzle, MEDIUM, SIZES, solveLogic, validate, VARIANTS } from './logic';

const grid = (n: number, cells: number[]): boolean[] => {
  const g = new Array<boolean>(n * n).fill(false);
  cells.forEach((i) => (g[i] = true));
  return g;
};

const puzzle = (n: number, clues: number[]): KuromasuPuzzle => ({ size: n, clues, solution: [], variant: String(n), seed: 0 });
const given = (p: KuromasuPuzzle) => p.clues.filter(Boolean).length;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

const SEEDS = Array.from({ length: 6 }, (_, k) => k + 1);
/** Generated puzzles are kept for the tests that compare difficulties. */
const made = new Map<string, KuromasuPuzzle>();
const make = (id: string, seed: number): KuromasuPuzzle => {
  const key = `${id}/${seed}`;
  if (!made.has(key)) made.set(key, generate(id, seed));
  return made.get(key)!;
};

const FIXTURE: KuromasuPuzzle = {
  size: 5,
  clues: [0, 6, 0, 0, 2, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 6, 0],
  solution: '0010010001001001000100100'.split('').map((x) => x === '1'),
  variant: '5',
  seed: 0,
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('7', 42)).toEqual(generate('7', 42));
    expect(generate('7', 42).clues).not.toEqual(generate('7', 43).clues);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap(({ id }) => [`${id}e`, id, `${id}h`]));
    expect(VARIANTS.find((v) => v.id === '9h')?.label).toBe('9×9 Hard');
    expect(generate('5h', 3).variant).toBe('5h');
  });

  it('keeps the Medium puzzles from before there were difficulties', () => {
    expect(generate('5', 42).clues.join('')).toBe('2000300030050000000060000');
  });

  it('shades about a fifth of the grid or more, also when the top-left corner is shaded', () => {
    // The connectivity check used to start its flood at the corner even once that was shaded, and then turned down
    // every further cell: a grid with the corner shaded early ended up with one or two shaded cells.
    const puzzles = Array.from({ length: 40 }, (_, seed) => generate('7', seed + 1));
    for (const p of puzzles) expect(p.solution.filter(Boolean).length).toBeGreaterThanOrEqual(9);
    expect(puzzles.some((p) => p.solution[0])).toBe(true);
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (const seed of SEEDS) {
        const p = make(id, seed);
        const n = parseInt(id, 10);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(n);
        expect(p.clues).toHaveLength(n * n);
        expect(p.clues.every((c, i) => c === 0 || (c >= 1 && !p.solution[i]))).toBe(true);
        expect(p.clues.some(Boolean)).toBe(true);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        expect(solveLogic(p)).toMatchObject({ solved: true, shaded: p.solution });
        // Easy never needs lookahead; the others can't do without it.
        if (id.endsWith('e')) expect(solveLogic(p, false).solved).toBe(true);
        else expect(solveLogic(p, false).solved).toBe(false);
        // Medium needs it a few times at most.
        if (id in MEDIUM) expect(solveLogic(p).lookaheads).toBeLessThanOrEqual(MEDIUM[id]);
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
  // A single shaded centre: the corner sees itself plus two cells each way.
  it('accepts a correct shading', () => {
    expect(validate(puzzle(3, [5, 3, 0, 0, 0, 0, 0, 0, 0]), grid(3, [4]))).toBe(true);
  });

  it('rejects a wrong visibility count', () => {
    expect(validate(puzzle(3, [4, 0, 0, 0, 0, 0, 0, 0, 0]), grid(3, [4]))).toBe(false);
  });

  it('rejects a shaded numbered cell and touching shaded cells', () => {
    expect(validate(puzzle(3, [0, 0, 0, 0, 1, 0, 0, 0, 0]), grid(3, [4]))).toBe(false);
    expect(validate(puzzle(3, new Array(9).fill(0)), grid(3, [0, 1]))).toBe(false);
  });

  it('rejects white cells that are split apart', () => {
    // Shading (0,1) and (1,0) isolates the corner (0,0).
    expect(validate(puzzle(3, new Array(9).fill(0)), grid(3, [1, 3]))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves a stored puzzle', () => {
    expect(countSolutions(FIXTURE)).toBe(1);
    expect(solveLogic(FIXTURE)).toMatchObject({ solved: true, shaded: FIXTURE.solution });
  });

  it('a number that sees everything keeps its row and column white', () => {
    const p = puzzle(3, [5, 0, 0, 0, 0, 0, 0, 0, 0]);
    const d = solveLogic(p);
    expect(d.shaded.filter(Boolean)).toHaveLength(0);
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = puzzle(3, [5, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle(3, [9, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(0);
  });
});
