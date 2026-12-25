import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VARIANT,
  EASY_ROUNDS,
  EASY_START,
  EMPTY,
  FILLED,
  HARD_ROUNDS,
  HARD_START,
  UNKNOWN,
  VARIANTS,
  cluesFor,
  generate,
  generatePuzzle,
  lineClue,
  solveLine,
  solveLogically,
  solveRounds,
  type Knowledge,
} from './logic';

const U = UNKNOWN;
const E = EMPTY;
const F = FILLED;

/** Counts solutions (up to `limit`) by brute-force backtracking over rows. */
function countSolutions(rows: number[][], cols: number[][], limit = 2): number {
  const size = rows.length;
  const patterns = rows.map((clue) => {
    const out: number[][] = [];
    for (let mask = 0; mask < 1 << size; mask++) {
      const line = Array.from({ length: size }, (_, i) => (mask >> i) & 1);
      if (JSON.stringify(lineClue(line)) === JSON.stringify(clue)) out.push(line);
    }
    return out;
  });
  const grid: number[][] = [];
  let count = 0;
  const search = (r: number) => {
    if (count >= limit) return;
    if (r === size) {
      if (cols.every((clue, c) => JSON.stringify(lineClue(grid.map((g) => g[c]))) === JSON.stringify(clue))) count++;
      return;
    }
    for (const p of patterns[r]) {
      grid.push(p);
      const feasible = cols.every((clue, c) => {
        const partial = Array.from({ length: size }, (_, i) => (i <= r ? grid[i][c] : U)) as Knowledge[];
        return solveLine(clue, partial) !== null;
      });
      if (feasible) search(r + 1);
      grid.pop();
    }
  };
  search(0);
  return count;
}

describe('lineClue', () => {
  it('computes run lengths', () => {
    expect(lineClue([1, 1, 0, 1, 0, 0, 1, 1, 1, 0])).toEqual([2, 1, 3]);
    expect(lineClue([0, 0, 0])).toEqual([]);
    expect(lineClue([1, 1, 1])).toEqual([3]);
  });
});

describe('solveLine', () => {
  it('fills overlapping cells of a large block', () => {
    const line: Knowledge[] = new Array(10).fill(U);
    expect(solveLine([8], line)).toEqual([U, U, F, F, F, F, F, F, U, U]);
  });

  it('solves a line exactly filled by its clue', () => {
    const line: Knowledge[] = new Array(10).fill(U);
    expect(solveLine([3, 2, 3], line)).toEqual([F, F, F, E, F, F, E, F, F, F]);
  });

  it('empties every cell for an empty clue', () => {
    expect(solveLine([], [U, U, U])).toEqual([E, E, E]);
  });

  it('uses existing knowledge', () => {
    expect(solveLine([1], [U, F, U, U])).toEqual([E, F, E, E]);
    expect(solveLine([2], [E, U, U, E])).toEqual([E, F, F, E]);
  });

  it('detects contradictions', () => {
    expect(solveLine([3], [U, E, U, E])).toBeNull();
    expect(solveLine([1], [F, U, F])).toBeNull();
  });
});

describe('solveLogically', () => {
  it('reports ambiguous puzzles as unsolved', () => {
    // Two diagonal solutions share these clues.
    expect(countSolutions([[1], [1]], [[1], [1]])).toBe(2);
    const result = solveLogically([[1], [1]], [[1], [1]]);
    expect(result.solved).toBe(false);
  });

  it('solves a simple puzzle', () => {
    const solution = [1, 1, 0, 1, 0, 0, 1, 1, 1];
    const { rows, cols } = cluesFor(solution, 3);
    const result = solveLogically(rows, cols);
    expect(result.solved).toBe(true);
    expect(result.grid).toEqual(solution);
  });
});

describe('solveRounds', () => {
  it('counts the cells each round settles', () => {
    // The 3s fill their lines at once; the 1s need the crosses those leave behind.
    const { rows, cols } = cluesFor([1, 1, 1, 1, 0, 0, 1, 0, 0], 3);
    expect(solveRounds(rows, cols)).toEqual([5, 4]);
  });

  it('stops short of the whole grid when line logic does', () => {
    expect(solveRounds([[1], [1]], [[1], [1]])).toEqual([]);
  });
});

describe('generatePuzzle', () => {
  it('is deterministic for a seed', () => {
    expect(generatePuzzle(10, 42)).toEqual(generatePuzzle(10, 42));
  });

  it('produces 10x10 puzzles solvable by logic alone', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const puzzle = generatePuzzle(10, seed);
      expect(puzzle.solution).toHaveLength(100);
      expect(cluesFor(puzzle.solution, 10)).toEqual({ rows: puzzle.rows, cols: puzzle.cols });
      const result = solveLogically(puzzle.rows, puzzle.cols);
      expect(result.solved).toBe(true);
      expect(result.grid).toEqual(puzzle.solution);
    }
  });

  it('produces puzzles with exactly one solution (brute-force check)', () => {
    for (let seed = 1000; seed < 1010; seed++) {
      const puzzle = generatePuzzle(10, seed);
      expect(countSolutions(puzzle.rows, puzzle.cols)).toBe(1);
    }
  });
});

describe('generate', () => {
  it('is deterministic for a seed, and Medium is what generatePuzzle makes', () => {
    expect(generate('10h', 42)).toEqual(generate('10h', 42));
    expect(generate('10h', 42).solution).not.toEqual(generate('10h', 43).solution);
    expect(generate('10', 42)).toEqual(generatePuzzle(10, 42));
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 5).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS).toEqual([
      { id: '5e', label: '5×5 Easy' },
      { id: '5', label: '5×5 Medium' },
      { id: '5h', label: '5×5 Hard' },
      { id: '10e', label: '10×10 Easy' },
      { id: '10', label: '10×10 Medium' },
      { id: '10h', label: '10×10 Hard' },
    ]);
  });

  for (const { id } of VARIANTS) {
    it(`produces ${id} puzzles solvable by logic alone, of the right difficulty`, () => {
      for (let seed = 1; seed <= 30; seed++) {
        const puzzle = generate(id, seed);
        const n = puzzle.size;
        expect(n).toBe(parseInt(id, 10));
        expect(puzzle.variant).toBe(id);
        expect(cluesFor(puzzle.solution, n)).toEqual({ rows: puzzle.rows, cols: puzzle.cols });
        expect(puzzle.rows.concat(puzzle.cols).every((clue) => clue.length > 0)).toBe(true);
        expect(solveLogically(puzzle.rows, puzzle.cols)).toMatchObject({ solved: true, grid: puzzle.solution });
        const rounds = solveRounds(puzzle.rows, puzzle.cols);
        expect(rounds.reduce((sum, count) => sum + count, 0)).toBe(n * n);
        // Easy gives half the grid away at once and is soon done; Hard gives little away and takes many rounds.
        if (id.endsWith('e')) {
          expect(rounds.length).toBeLessThanOrEqual(EASY_ROUNDS[n]);
          expect(rounds[0]).toBeGreaterThanOrEqual(n * n * EASY_START);
        } else if (id.endsWith('h')) {
          expect(rounds.length).toBeGreaterThanOrEqual(HARD_ROUNDS[n]);
          expect(rounds[0]).toBeLessThanOrEqual(n * n * HARD_START[n]);
        }
        if (seed <= 3) expect(countSolutions(puzzle.rows, puzzle.cols)).toBe(1);
      }
    });
  }
});
