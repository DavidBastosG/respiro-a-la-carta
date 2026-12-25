import { describe, expect, it } from 'vitest';
import {
  countSolutions, DEFAULT_VARIANT, generate, hardLookaheads, type NorinoriPuzzle, SIZES, solveLogic, twoCellRegions,
  validate, VARIANTS,
} from './logic';

/** Rows of region letters; the solution is empty. */
const puzzle = (rows: string[]): NorinoriPuzzle => {
  const letters = [...new Set(rows.join(''))];
  return {
    size: rows.length,
    regions: rows.join('').split('').map((ch) => letters.indexOf(ch)),
    solution: [],
    variant: String(rows.length),
    seed: 0,
  };
};

const shade = (n: number, cells: number[]): boolean[] => {
  const grid = new Array<boolean>(n * n).fill(false);
  cells.forEach((i) => (grid[i] = true));
  return grid;
};

// Two stored 5×5 puzzles: the plain deductions finish the first and stall three times on the second.
const PLAIN = ['eeeee', 'ceedd', 'ceeee', 'ebbea', 'eeeea'];
const STALLS = ['eeeee', 'ceedd', 'cbeed', 'cbbea', 'eeeea'];

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['5e', '5', '5h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('5', 42).regions).not.toEqual(generate('5', 43).regions);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
    expect(generate('7h', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap((s) => [`${s.id}e`, s.id, `${s.id}h`]));
    expect(VARIANTS.find((v) => v.id === '6h')?.label).toBe('6×6 Hard');
  });

  for (const { id: size } of SIZES) {
    it(`size ${size}: unique, logically solvable, consistent and of the right difficulty`, () => {
      const n = Number(size);
      // Two-cell regions per puzzle at [Easy, Medium, Hard], added up over the seeds.
      const tiny = ['e', '', 'h'].map((difficulty) => {
        let sum = 0;
        for (let seed = 1; seed <= 5; seed++) {
          const p = generate(size + difficulty, seed);
          expect(p.size).toBe(n);
          expect(p.variant).toBe(size + difficulty);
          expect(p.regions).toHaveLength(n * n);
          expect(p.solution).toHaveLength(n * n);
          const regionCount = Math.max(...p.regions) + 1;
          expect(p.solution.filter(Boolean)).toHaveLength(regionCount * 2);
          expect(countSolutions(p)).toBe(1);
          expect(validate(p, p.solution)).toBe(true);
          const res = solveLogic(p);
          expect(res).toMatchObject({ solved: true, shaded: p.solution });
          // Easy falls to the plain deductions; they stall on Medium at least once, and on Hard again and again.
          if (difficulty === 'e') expect(solveLogic(p, false)).toMatchObject({ solved: true, lookaheads: 0, open: 0 });
          else expect(solveLogic(p, false).solved).toBe(false);
          if (difficulty === '') expect(res.lookaheads).toBeGreaterThanOrEqual(1);
          if (difficulty === '') expect(res.lookaheads).toBeLessThan(hardLookaheads(n));
          if (difficulty === 'h') expect(res.lookaheads).toBeGreaterThanOrEqual(hardLookaheads(n));
          sum += twoCellRegions(p.regions);
        }
        return sum;
      });
      // A two-cell region is a domino given away: Easy has the most, Hard the fewest.
      expect(tiny[0]).toBeGreaterThan(tiny[1]);
      expect(tiny[1]).toBeGreaterThan(tiny[2]);
    }, 240_000);
  }

  it('lays dominoes across region borders', () => {
    // Regions whose two shaded cells are not side by side: each is half of a different domino.
    let split = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { size: n, regions, solution } = generate('5e', seed);
      for (let g = 0; g <= Math.max(...regions); g++) {
        const [a, b] = solution.flatMap((on, i) => (on && regions[i] === g ? [i] : []));
        if (b - a !== n && (b - a !== 1 || b % n === 0)) split++;
      }
    }
    expect(split).toBeGreaterThan(0);
  });
});

describe('validate', () => {
  // Four 2×2 blocks.
  const p = puzzle(['aabb', 'aabb', 'ccdd', 'ccdd']);
  const GOOD = [0, 1, 3, 7, 8, 12, 14, 15];

  it('accepts one domino per region', () => {
    expect(validate(p, shade(4, GOOD))).toBe(true);
  });

  it('rejects a region with the wrong number of shaded cells', () => {
    expect(validate(p, shade(4, [...GOOD, 5]))).toBe(false);
    expect(validate(p, shade(4, GOOD.slice(2)))).toBe(false);
  });

  it('rejects shaded cells that are not in exactly one domino', () => {
    // (0,0) and (1,1) are shaded but only touch each other diagonally.
    expect(validate(p, shade(4, [0, 5, 3, 7, 8, 12, 14, 15]))).toBe(false);
    // Two dominoes touching side by side form a tetromino.
    expect(validate(p, shade(4, [0, 1, 2, 3, 8, 12, 14, 15]))).toBe(false);
  });

  it('rejects a wrong-sized grid', () => {
    expect(validate(p, shade(3, []))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('a region of two cells is fully shaded and its neighbours are not', () => {
    const p = puzzle(['aabb', 'bbbb', 'bbbb', 'bbbb']);
    const { shaded, solved } = solveLogic(p);
    expect(solved).toBe(false);
    expect(shaded.slice(0, 2)).toEqual([true, true]);
    expect(twoCellRegions(p.regions)).toBe(1);
  });

  it('counts how often the plain deductions stall and lookahead has to step in', () => {
    const plain = puzzle(PLAIN);
    expect(solveLogic(plain, false)).toMatchObject({ solved: true, lookaheads: 0, open: 0 });
    const stalls = puzzle(STALLS);
    expect(countSolutions(stalls)).toBe(1);
    expect(solveLogic(stalls, false).solved).toBe(false);
    expect(solveLogic(stalls)).toMatchObject({ solved: true, lookaheads: 3, open: 14 });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = puzzle(['aabb', 'aabb', 'ccdd', 'ccdd']);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle(['ab', 'bb']))).toBe(0);
    expect(countSolutions(puzzle(['aa', 'bb']))).toBe(0);
  });
});
