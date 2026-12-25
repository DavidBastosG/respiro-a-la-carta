import { describe, expect, it } from 'vitest';
import {
  BALANCE,
  clashes,
  COMBINED,
  DEFAULT_VARIANT,
  EMPTY,
  HARD_STUCK,
  SIZES,
  TRIPLES,
  UNIQUE,
  VARIANTS,
  countSolutions,
  generate,
  linePatterns,
  solveLogic,
  stuck,
  validate,
} from './logic';

const _ = EMPTY;

// A valid 4×4 grid used to check the rules.
const GRID4 = [
  0, 1, 1, 0,
  1, 0, 0, 1,
  0, 0, 1, 1,
  1, 1, 0, 0,
];
const open4 = { size: 4, givens: new Array(16).fill(EMPTY) };

describe('linePatterns', () => {
  it('lists balanced lines without triples', () => {
    expect(linePatterns(4)).toHaveLength(6);
    expect(linePatterns(6)).toHaveLength(14);
    for (const p of linePatterns(6)) expect(p.toString(2).padStart(6, '0')).not.toMatch(/000|111/);
  });
});

describe('validate', () => {
  it('accepts a valid grid', () => {
    expect(validate(open4, GRID4)).toBe(true);
  });

  it('rejects three equal values in a row', () => {
    expect(validate({ size: 6, givens: new Array(36).fill(_) }, [
      0, 0, 0, 1, 1, 1,
      1, 1, 0, 0, 1, 0,
      0, 1, 1, 0, 0, 1,
      1, 0, 0, 1, 1, 0,
      0, 1, 1, 0, 0, 1,
      1, 0, 1, 1, 0, 0,
    ])).toBe(false);
  });

  it('rejects unbalanced lines', () => {
    const grid = [...GRID4];
    grid[0] = 1;
    expect(validate(open4, grid)).toBe(false);
  });

  it('rejects identical rows', () => {
    expect(validate(open4, [
      0, 1, 1, 0,
      0, 1, 1, 0,
      1, 0, 0, 1,
      1, 0, 0, 1,
    ])).toBe(false);
  });

  it('rejects grids that contradict the givens', () => {
    const givens = new Array(16).fill(_);
    givens[0] = 1;
    expect(validate({ size: 4, givens }, GRID4)).toBe(false);
  });
});

describe('solvers', () => {
  it('applies the no-three and balance rules', () => {
    const givens = new Array(16).fill(_);
    // 0 0 _ _ → the third cell must be 1, then balance fixes the fourth.
    givens[0] = 0;
    givens[1] = 0;
    const { grid } = solveLogic({ size: 4, givens });
    expect(grid.slice(0, 4)).toEqual([0, 0, 1, 1]);
    expect(solveLogic({ size: 4, givens }, TRIPLES).grid.slice(0, 4)).toEqual([0, 0, 1, _]);
  });

  it('combines both rules on a line once neither settles anything alone', () => {
    // The row needs two more 1s and one 0: a 0 in either end cell would leave three 1s in a row.
    const givens = new Array(36).fill(_);
    givens[0] = 0;
    givens[5] = 0;
    expect(solveLogic({ size: 6, givens }, BALANCE).grid.slice(0, 6)).toEqual([0, _, _, _, _, 0]);
    const { grid, level, steps } = solveLogic({ size: 6, givens });
    expect(grid.slice(0, 6)).toEqual([0, 1, _, _, 1, 0]);
    expect(level).toBe(COMBINED);
    expect(stuck(steps)).toBe(1);
  });

  it('uses the unique-lines rule', () => {
    // Row 0 is complete; row 1 has two candidates left, one of which equals row 0.
    const givens = [
      0, 1, 1, 0,
      _, _, 1, 0,
      _, _, _, _,
      _, _, _, _,
    ];
    expect(solveLogic({ size: 4, givens }, COMBINED).grid.slice(4, 8)).toEqual([_, _, 1, 0]);
    const { grid, level } = solveLogic({ size: 4, givens });
    expect(grid.slice(4, 8)).toEqual([1, 0, 1, 0]);
    expect(level).toBe(UNIQUE);
  });

  it('counts ambiguous puzzles', () => {
    expect(countSolutions(open4)).toBe(2);
    expect(countSolutions(open4, 100)).toBe(72);
    expect(solveLogic(open4).solved).toBe(false);
  });
});

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('8', 42)).toEqual(generate('8', 42));
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 5).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['6e', '6', '6h', '8e', '8', '8h', '10e', '10', '10h']);
    expect(VARIANTS).toHaveLength(SIZES.length * 3);
    expect(VARIANTS.find((v) => v.id === '10h')?.label).toBe('10×10 Hard');
  });

  for (const { id } of VARIANTS) {
    it(`makes unique ${id} puzzles solvable by logic, of the right difficulty`, () => {
      const n = parseInt(id, 10);
      for (let seed = 1; seed <= 6; seed++) {
        const p = generate(id, seed);
        expect(p.size).toBe(n);
        expect(p.variant).toBe(id);
        expect(validate(p, p.solution)).toBe(true);
        p.givens.forEach((g, i) => g !== EMPTY && expect(g).toBe(p.solution[i]));
        expect(countSolutions(p)).toBe(1);
        const result = solveLogic(p);
        expect(result.solved).toBe(true);
        expect(result.grid).toEqual(p.solution);
        // Easy falls to no-three-in-a-row and balance and keeps more givens; Hard gets stuck on them often.
        const givens = p.givens.filter((g) => g !== EMPTY).length / (n * n);
        if (id.endsWith('e')) {
          expect(solveLogic(p, BALANCE).solved).toBe(true);
          expect(givens).toBeGreaterThan(0.38);
        } else if (id.endsWith('h')) {
          expect(stuck(result.steps)).toBeGreaterThanOrEqual(HARD_STUCK[n]);
          expect(givens).toBeLessThan(0.3);
        } else {
          expect(givens).toBeLessThan(0.32);
        }
      }
    }, 60_000);
  }
});

describe('clashes', () => {
  it('flags triples, overfull lines and identical complete lines', () => {
    expect([...clashes(4, [
      0, 0, 0, _,
      _, _, _, _,
      _, _, _, _,
      _, _, _, _,
    ])].sort()).toEqual([0, 1, 2]);
    expect([...clashes(4, [
      0, 1, 1, 0,
      0, 1, 1, 0,
      _, _, _, _,
      _, _, _, _,
    ])].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('leaves valid and unfinished lines alone', () => {
    expect(clashes(4, GRID4).size).toBe(0);
    expect(clashes(4, [
      0, 1, 1, 0,
      0, 1, 1, _,
      _, _, _, _,
      _, _, _, _,
    ]).size).toBe(0);
  });
});
