import { describe, expect, it } from 'vitest';
import {
  countSolutions,
  DEFAULT_VARIANT,
  generate,
  SIZES,
  type SkyscrapersPuzzle,
  solveLogic,
  validate,
  VARIANTS,
  visible,
} from './logic';

const GRID = [1, 2, 3, 4, 2, 3, 4, 1, 3, 4, 1, 2, 4, 1, 2, 3];

/** All edge clues of GRID (a cyclic Latin square), or none. */
const puzzle = (full: boolean): SkyscrapersPuzzle => {
  const n = 4;
  const col = (c: number) => Array.from({ length: n }, (_, r) => GRID[r * n + c]);
  const row = (r: number) => GRID.slice(r * n, r * n + n);
  const maybe = (x: number) => (full ? x : 0);
  return {
    size: n,
    top: Array.from({ length: n }, (_, c) => maybe(visible(col(c)))),
    bottom: Array.from({ length: n }, (_, c) => maybe(visible(col(c).reverse()))),
    left: Array.from({ length: n }, (_, r) => maybe(visible(row(r)))),
    right: Array.from({ length: n }, (_, r) => maybe(visible(row(r).reverse()))),
    solution: GRID,
    variant: '4',
    seed: 0,
  };
};

describe('visible', () => {
  it('counts buildings not hidden by taller ones', () => {
    expect(visible([1, 2, 3, 4])).toBe(4);
    expect(visible([4, 3, 2, 1])).toBe(1);
    expect(visible([2, 1, 4, 3])).toBe(2);
    expect(visible([3, 1, 2, 4])).toBe(2);
  });
});

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('5', 42)).toEqual(generate('5', 42));
    expect(generate('5', 42).solution).not.toEqual(generate('5', 43).solution);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['4e', '4', '4h', '5e', '5', '5h', '6e', '6', '6h']);
    expect(VARIANTS.find((v) => v.id === '6h')?.label).toBe('6×6 Hard');
    expect(generate('4h', 3).variant).toBe('4h');
  });

  /** Clues given and rounds taken over the seeds of each variant, collected by the tests below. */
  const totals: Record<string, { clues: number; rounds: number }> = {};
  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable, consistent and of the right difficulty`, () => {
      totals[id] = { clues: 0, rounds: 0 };
      for (let seed = 1; seed <= 8; seed++) {
        const p = generate(id, seed);
        const n = parseInt(id, 10);
        expect(p.size).toBe(n);
        expect(p.variant).toBe(id);
        for (const side of [p.top, p.bottom, p.left, p.right]) {
          expect(side).toHaveLength(n);
          expect(side.every((x) => Number.isInteger(x) && x >= 0 && x <= n)).toBe(true);
        }
        expect(p.solution).toHaveLength(n * n);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        const { rounds, ...solved } = solveLogic(p);
        expect(solved).toEqual({ solved: true, grid: p.solution });
        // Easy needs no more than reading each clue by itself (one more round on 6×6); Hard needs much more.
        if (id.endsWith('e')) expect(rounds).toBeLessThanOrEqual(n === 6 ? 1 : 0);
        if (id.endsWith('h')) expect(rounds).toBeGreaterThanOrEqual(n - 2);
        // Not every clue is given, and not all of them are the trivial 1s and Ns.
        const clues = [...p.top, ...p.bottom, ...p.left, ...p.right].filter(Boolean);
        expect(clues.length).toBeLessThan(4 * n);
        expect(clues.some((c) => c > 1 && c < n)).toBe(true);
        totals[id].clues += clues.length;
        totals[id].rounds += rounds;
      }
    }, 60_000);
  }

  it('gives fewer clues and takes more rounds the harder the level', () => {
    for (const { id } of SIZES) {
      const [easy, medium, hard] = [`${id}e`, id, `${id}h`].map((v) => totals[v]);
      expect(easy.clues).toBeGreaterThan(medium.clues);
      expect(medium.clues).toBeGreaterThan(hard.clues);
      expect(easy.rounds).toBeLessThan(medium.rounds);
      expect(medium.rounds).toBeLessThan(hard.rounds);
    }
  });
});

describe('validate', () => {
  it('accepts the solution and rejects a broken grid', () => {
    const p = puzzle(true);
    expect(validate(p, GRID)).toBe(true);
    const swapped = GRID.slice();
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    expect(validate(p, swapped)).toBe(false);
  });

  it('rejects a Latin square that breaks a clue', () => {
    const p = puzzle(true);
    // Another Latin square: rows reversed.
    const other = [4, 3, 2, 1, 1, 4, 3, 2, 2, 1, 4, 3, 3, 2, 1, 4];
    expect(validate(p, other)).toBe(false);
    expect(validate(puzzle(false), other)).toBe(true);
  });

  it('rejects repeated heights', () => {
    expect(validate(puzzle(false), new Array(16).fill(1))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('a 4 clue forces the row 1 2 3 4', () => {
    const p = { ...puzzle(false), left: [4, 0, 0, 0] };
    const { grid, solved } = solveLogic(p);
    expect(solved).toBe(false);
    expect(grid.slice(0, 4)).toEqual([1, 2, 3, 4]);
  });

  it('a 1 clue puts the tallest building next to the edge', () => {
    const p = { ...puzzle(false), top: [1, 0, 0, 0] };
    expect(solveLogic(p).grid[0]).toBe(4);
  });

  it('counts how often it has to go round the clues', () => {
    const p = puzzle(false);
    // A 4 is read off by itself; the 3 and the 2 next to it only help once the first column is known.
    expect(solveLogic({ ...p, top: [4, 0, 0, 0] }).rounds).toBe(0);
    expect(solveLogic({ ...p, top: [4, 3, 2, 0] })).toEqual({ solved: true, grid: GRID, rounds: 1 });
    const sparse = { ...p, top: [4, 0, 2, 0], bottom: [0, 2, 0, 0], left: [0, 3, 0, 0] };
    expect(solveLogic(sparse)).toEqual({ solved: true, grid: GRID, rounds: 2 });
  });

  it('solves the full clue set', () => {
    expect(solveLogic(puzzle(true))).toMatchObject({ solved: true, grid: GRID });
    expect(countSolutions(puzzle(true))).toBe(1);
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    expect(countSolutions(puzzle(false))).toBe(2);
    expect(solveLogic(puzzle(false)).solved).toBe(false);
  });

  it('reports 0 for contradictory clues', () => {
    expect(countSolutions({ ...puzzle(false), left: [4, 0, 0, 0], right: [4, 0, 0, 0] })).toBe(0);
  });
});
