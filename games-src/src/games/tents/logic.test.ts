import { describe, expect, it } from 'vitest';
import {
  countSolutions,
  DEFAULT_VARIANT,
  generate,
  HARD_STUCK,
  SIZES,
  solveLogic,
  solveRounds,
  validate,
  VARIANTS,
  type TentsPuzzle,
} from './logic';

/** Builds a puzzle from rows: `T` tree, `A` tent (the solution), `.` grass. Counts are derived from the tents. */
const parse = (rows: string[]): TentsPuzzle => {
  const n = rows.length;
  const cells = rows.join('').split('');
  const solution = cells.map((ch) => ch === 'A');
  return {
    size: n,
    trees: cells.map((ch) => ch === 'T'),
    rowCounts: rows.map((row) => row.split('').filter((ch) => ch === 'A').length),
    colCounts: Array.from({ length: n }, (_, c) => rows.filter((row) => row[c] === 'A').length),
    solution,
    variant: String(n),
    seed: 0,
  };
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('8', 42)).toEqual(generate('8', 42));
    expect(generate('8', 42).trees).not.toEqual(generate('8', 43).trees);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['6e', '6', '6h', '8e', '8', '8h', '10e', '10', '10h']);
    expect(VARIANTS).toHaveLength(SIZES.length * 3);
    expect(VARIANTS.find((v) => v.id === '6e')?.label).toBe('6×6 Easy');
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable, consistent and of the right difficulty`, () => {
      // Hard layouts take a few hundred tries each, so fewer of them.
      for (let seed = 1; seed <= (id.endsWith('h') ? 3 : 5); seed++) {
        const p = generate(id, seed);
        const n = parseInt(id, 10);
        expect(p.size).toBe(n);
        expect(p.variant).toBe(id);
        expect(p.trees).toHaveLength(n * n);
        expect(p.solution).toHaveLength(n * n);
        expect(p.solution.filter(Boolean)).toHaveLength(p.trees.filter(Boolean).length);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        const result = solveLogic(p);
        expect(result).toMatchObject({ solved: true, tents: p.solution });
        // Easy opens wide and never needs the common-neighbour reasoning; Medium needs it, but fewer times than
        // Hard, which needs it again and again.
        expect(solveLogic(p, false).solved).toBe(id.endsWith('e'));
        if (id.endsWith('e')) {
          expect(result.stuck).toBe(0);
          const { rounds, first } = solveRounds(p);
          expect(rounds).toBeLessThanOrEqual(n / 2);
          expect(first).toBeGreaterThanOrEqual(0.5);
        } else if (id.endsWith('h')) {
          expect(result.stuck).toBeGreaterThanOrEqual(HARD_STUCK);
        } else {
          expect(result.stuck).toBeGreaterThanOrEqual(1);
          expect(result.stuck).toBeLessThan(HARD_STUCK);
        }
      }
    }, 60_000);
  }
});

describe('validate', () => {
  const p = parse(['TA.T', '...A', '.T..', '.A..']);

  it('accepts the intended layout', () => {
    expect(validate(p, p.solution)).toBe(true);
  });

  it('rejects tents that touch diagonally', () => {
    const q = parse(['TA..', '.TA.', '....', '....']);
    expect(validate(q, q.solution)).toBe(false);
  });

  it('rejects wrong row counts', () => {
    const grid = p.solution.slice();
    grid[1] = false;
    grid[2] = true;
    expect(validate(p, grid)).toBe(false);
  });

  it('rejects a tent on a tree', () => {
    const grid = p.solution.slice();
    grid[0] = true;
    grid[1] = false;
    expect(validate(p, grid)).toBe(false);
  });

  it('requires a one-to-one matching of trees and tents', () => {
    // The tent between the two trees serves only one of them; the other tent has no tree at all.
    const q = parse(['TAT', '...', 'A..']);
    expect(validate(q, q.solution)).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves a puzzle by counts, tree adjacency and non-touching', () => {
    const p = parse(['TA.T', '...A', '.T..', '.A..']);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toEqual({ solved: true, tents: p.solution, stuck: 0 });
    expect(solveRounds(p)).toEqual({ rounds: 2, first: 0.75 });
  });

  it('needs the common neighbour of a tree’s candidates when the basic deductions run dry', () => {
    // The top tree takes its tent from the right or from below. Either one touches the last cell of the second
    // row, which leaves the last column just two cells for its two tents.
    const p = parse(['...TA', 'AT...', '...AT', '.A..T', '.T..A']);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p, false).solved).toBe(false);
    expect(solveLogic(p)).toEqual({ solved: true, tents: p.solution, stuck: 1 });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    // Trees stacked in column 1: the tents are either (0,0) + (1,2) or (0,2) + (1,0).
    const p: TentsPuzzle = {
      size: 4,
      trees: [false, true, false, false, false, true, false, false, false, false, false, false, false, false, false, false],
      rowCounts: [1, 1, 0, 0],
      colCounts: [1, 0, 1, 0],
      solution: [],
      variant: '4',
      seed: 0,
    };
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    const p = parse(['TA.T', '...A', '.T..', '.A..']);
    expect(countSolutions({ ...p, rowCounts: [2, 1, 0, 0] })).toBe(0);
  });
});
