import { describe, expect, it } from 'vitest';
import { countSolutions, DEFAULT_VARIANT, generate, type HitoriPuzzle, LOCAL, solveLogic, spareShade, validate, VARIANTS } from './logic';

const puzzle = (size: number, numbers: number[], solution: boolean[] = []): HitoriPuzzle => ({
  size,
  numbers,
  solution,
  variant: String(size),
  seed: 0,
});

const shade = (size: number, cells: number[]): boolean[] => {
  const grid = new Array<boolean>(size * size).fill(false);
  for (const i of cells) grid[i] = true;
  return grid;
};

/** The three rules the player is told, and nothing else: no repeats left, no shaded cells touching, the rest in one piece. */
const obeysStatedRules = ({ size: n, numbers }: HitoriPuzzle, grid: boolean[]): boolean => {
  const beside = (i: number) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((j) => j >= 0 && j < n * n);
  for (let k = 0; k < n; k++) {
    for (const line of [numbers.map((_, i) => i).filter((i) => Math.floor(i / n) === k), numbers.map((_, i) => i).filter((i) => i % n === k)]) {
      const left = line.filter((i) => !grid[i]).map((i) => numbers[i]);
      if (new Set(left).size !== left.length) return false;
    }
  }
  if (grid.some((s, i) => s && beside(i).some((j) => grid[j]))) return false;
  const start = grid.indexOf(false);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length > 0) {
    for (const j of beside(stack.pop()!)) {
      if (!grid[j] && !seen.has(j)) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen.size === grid.filter((s) => !s).length;
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('7', 42)).toEqual(generate('7', 42));
    expect(generate('7', 42).numbers).not.toEqual(generate('7', 43).numbers);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
    expect(generate('9h', 1)).toEqual(generate(DEFAULT_VARIANT, 1));
  });

  it('offers every size at three difficulties', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['6e', '6', '6h', '7e', '7', '7h', '8e', '8', '8h']);
    expect(generate('8h', 3).variant).toBe('8h');
  });

  it('shades the top-left corner about as often as the others', () => {
    // The connectivity check used to start its flood at that corner even once it was shaded, and then let the
    // unshaded cells be cut apart: those grids were thrown away later, so the corner was rarely shaded.
    const puzzles = Array.from({ length: 60 }, (_, seed) => generate('6', seed + 1));
    const corner = (i: number) => puzzles.filter((p) => p.solution[i]).length;
    expect(corner(0)).toBeGreaterThanOrEqual(Math.min(corner(5), corner(30), corner(35)) / 2);
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (let seed = 1; seed <= 8; seed++) {
        const p = generate(id, seed);
        const n = parseInt(id);
        expect(p.size).toBe(n);
        expect(p.numbers).toHaveLength(n * n);
        expect(p.numbers.every((x) => Number.isInteger(x) && x >= 1 && x <= n)).toBe(true);
        expect(p.solution).toHaveLength(n * n);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        const { rounds, open, ...result } = solveLogic(p);
        expect(result).toEqual({ solved: true, shaded: p.solution });
        // Easy never needs connectivity; Hard needs it again and again, with much of the grid still open.
        expect(solveLogic(p, LOCAL).solved).toBe(rounds === 0);
        if (id.endsWith('e')) expect(rounds).toBe(0);
        if (id.endsWith('h')) {
          expect(rounds).toBeGreaterThanOrEqual(3);
          expect(open).toBeGreaterThanOrEqual((n * n) / 5);
        }
        // The solution is the only fill within the rules the player is told: no cell can be shaded on top of it.
        expect(obeysStatedRules(p, p.solution)).toBe(true);
        expect(spareShade(p, p.solution)).toBe(-1);
        for (let i = 0; i < n * n; i++) {
          if (!p.solution[i]) expect(obeysStatedRules(p, p.solution.map((s, j) => s || j === i)), `cell ${i}`).toBe(false);
        }
        const density = p.solution.filter(Boolean).length / (n * n);
        expect(density).toBeGreaterThan(0.15);
        expect(density).toBeLessThan(0.4);
      }
    }, 60_000);
  }
});

describe('countSolutions', () => {
  it('reports 2 for an ambiguous puzzle', () => {
    // Either (0,0) or (1,0) can be shaded.
    expect(countSolutions(puzzle(4, [2, 1, 2, 4, 2, 3, 4, 1, 3, 4, 1, 2, 4, 1, 2, 3]))).toBe(2);
  });

  it('never shades numbers unique in their row and column', () => {
    // Without the convention, shading any single cell would also be valid.
    expect(countSolutions(puzzle(2, [1, 2, 2, 1]))).toBe(1);
  });
});

describe('validate', () => {
  it('accepts a valid grid', () => {
    expect(validate(puzzle(2, [1, 2, 2, 1]), shade(2, []))).toBe(true);
  });

  it('rejects a grid of the wrong size', () => {
    expect(validate(puzzle(2, [1, 2, 2, 1]), shade(3, []))).toBe(false);
  });

  it('rejects repeated unshaded numbers', () => {
    expect(validate(puzzle(2, [1, 1, 2, 3]), shade(2, []))).toBe(false);
    expect(validate(puzzle(2, [1, 2, 1, 3]), shade(2, []))).toBe(false);
  });

  it('rejects touching shaded cells', () => {
    const p = puzzle(3, [1, 1, 3, 2, 3, 1, 3, 1, 2]);
    expect(validate(p, shade(3, [1]))).toBe(true);
    expect(validate(p, shade(3, [0, 1]))).toBe(false);
  });

  it('rejects disconnected unshaded cells', () => {
    const p = puzzle(3, [1, 1, 2, 1, 2, 1, 2, 1, 1]);
    expect(validate(p, shade(3, [1, 3, 8]))).toBe(false);
  });

  it('rejects shading a number unique in its row and column', () => {
    expect(validate(puzzle(2, [1, 2, 2, 1]), shade(2, [0]))).toBe(false);
  });
});

describe('solveLogic techniques', () => {
  it('sandwich: the middle of A x A is unshaded, shading its twins', () => {
    // Row 0 is 2 1 2, so (0,1) is unshaded and the other 1 in column 1, (3,1), is shaded.
    const { solved, shaded } = solveLogic(puzzle(4, [2, 1, 2, 4, 2, 3, 4, 1, 3, 4, 1, 2, 4, 1, 2, 3]));
    expect(solved).toBe(false);
    expect(shaded[13]).toBe(true);
  });

  it('adjacent pair: in A A one is shaded, so every other A in the line is shaded', () => {
    // Row 0 is 1 1 3 1: (0,3) must be shaded.
    const { shaded } = solveLogic(puzzle(4, [1, 1, 3, 1, 2, 3, 4, 1, 3, 4, 1, 2, 4, 1, 2, 3]));
    expect(shaded[3]).toBe(true);
  });

  it('connectivity: cells whose shading would split the unshaded area are unshaded', () => {
    // Local rules alone leave six cells undecided; connectivity finishes it.
    const numbers = [5, 1, 2, 4, 3, 5, 2, 2, 5, 2, 2, 2, 4, 3, 1, 4, 3, 2, 1, 2, 4, 4, 3, 2, 2];
    const solution = shade(5, [5, 7, 9, 11, 17, 20, 24]);
    const p = puzzle(5, numbers, solution);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toEqual({ solved: true, shaded: solution, rounds: 1, open: 6 });
    expect(solveLogic(p, LOCAL).solved).toBe(false);
  });

  it('does not guess on ambiguous puzzles', () => {
    expect(solveLogic(puzzle(4, [2, 1, 2, 4, 2, 3, 4, 1, 3, 4, 1, 2, 4, 1, 2, 3])).solved).toBe(false);
  });
});
