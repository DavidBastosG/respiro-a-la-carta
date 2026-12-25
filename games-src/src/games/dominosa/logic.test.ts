import { describe, expect, it } from 'vitest';
import {
  countSolutions, DEFAULT_VARIANT, type DominosaPuzzle, edgesFor, generate, hardLookaheads, openings, SIZES,
  solveLogic, validate, VARIANTS,
} from './logic';

const small = (numbers: number[]): DominosaPuzzle => ({ max: 1, rows: 2, cols: 3, numbers, edges: edgesFor(2, 3), solution: [], variant: '1', seed: 0 });

/** A stored double-3 puzzle (4 rows × 5 columns) and its dominoes as cell pairs. */
const FIXTURE_NUMBERS = '03312123103200310221'.split('').map(Number);
const FIXTURE_DOMINOES = ['0-1', '5-6', '10-11', '12-13', '15-16', '17-18', '2-7', '3-8', '4-9', '14-19'];
const fixture = (): DominosaPuzzle => {
  const edges = edgesFor(4, 5);
  return {
    max: 3,
    rows: 4,
    cols: 5,
    numbers: FIXTURE_NUMBERS,
    edges,
    solution: edges.map(([a, b]) => FIXTURE_DOMINOES.includes(`${a}-${b}`)),
    variant: '3',
    seed: 0,
  };
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['5e', '5', '5h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('5', 42).numbers).not.toEqual(generate('5', 43).numbers);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
    expect(generate('7h', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap((s) => [`${s.id}e`, s.id, `${s.id}h`]));
    expect(VARIANTS.find((v) => v.id === '6h')?.label).toBe('Double 6 Hard');
  });

  for (const { id: size } of SIZES) {
    it(`size ${size}: unique, logically solvable, consistent and of the right difficulty`, () => {
      const max = Number(size);
      // Openings per puzzle at [Easy, Medium, Hard], added up over the seeds.
      const opened = ['e', '', 'h'].map((difficulty) => {
        let sum = 0;
        for (let seed = 1; seed <= 8; seed++) {
          const p = generate(size + difficulty, seed);
          expect(p.variant).toBe(size + difficulty);
          expect([p.rows, p.cols]).toEqual([max + 1, max + 2]);
          expect(p.numbers).toHaveLength(p.rows * p.cols);
          expect(p.numbers.every((x) => x >= 0 && x <= max)).toBe(true);
          expect(p.solution.filter(Boolean)).toHaveLength((max + 1) * (max + 2) / 2);
          expect(countSolutions(p)).toBe(1);
          expect(validate(p, p.solution)).toBe(true);
          const res = solveLogic(p);
          expect(res).toMatchObject({ solved: true, layout: p.solution });
          // Easy falls to the plain deductions; on Medium they stall at least once, and on Hard several times.
          expect(solveLogic(p, false).solved).toBe(difficulty === 'e');
          if (difficulty === 'h') expect(res.lookaheads).toBeGreaterThanOrEqual(hardLookaheads(max));
          else if (difficulty === 'e') expect(res).toMatchObject({ lookaheads: 0, open: 0 });
          else {
            expect(res.lookaheads).toBeGreaterThanOrEqual(1);
            expect(res.lookaheads).toBeLessThan(hardLookaheads(max));
          }
          sum += openings(p);
        }
        return sum;
      });
      // Easy has many places to start from, Hard next to none.
      expect(opened[0]).toBeGreaterThan(opened[1]);
      expect(opened[1]).toBeGreaterThan(opened[2]);
    }, 60_000);
  }
});

describe('validate', () => {
  it('accepts the stored layout', () => {
    expect(validate(fixture(), fixture().solution)).toBe(true);
  });

  it('rejects an uncovered cell or an overlap', () => {
    const p = fixture();
    const missing = p.solution.slice();
    missing[p.edges.findIndex(([a, b]) => a === 0 && b === 1)] = false;
    expect(validate(p, missing)).toBe(false);
    const overlap = p.solution.slice();
    overlap[p.edges.findIndex(([a, b]) => a === 1 && b === 2)] = true;
    expect(validate(p, overlap)).toBe(false);
  });

  it('rejects a layout that uses a number pair twice', () => {
    // Every domino of this layout is a 0-1.
    const p = small([0, 1, 0, 1, 0, 1]);
    const bad = p.edges.map(([a, b]) => ['0-1', '3-4', '2-5'].includes(`${a}-${b}`));
    expect(validate(p, bad)).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves a stored puzzle', () => {
    const p = fixture();
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toMatchObject({ solved: true, layout: p.solution });
  });

  it('counts the pairs that touch in only one place as openings', () => {
    // 0-0 and 1-1 each touch once; 0-1 touches in five places.
    expect(openings(small([1, 0, 0, 0, 1, 1]))).toBe(2);
    expect(openings(small([0, 1, 0, 1, 0, 1]))).toBe(0);
  });

  it('a pair that fits in only one place is placed', () => {
    const p = small([1, 0, 0, 0, 1, 1]);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p).solved).toBe(true);
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = small([0, 0, 1, 0, 1, 1]);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(small([0, 1, 0, 1, 0, 1]))).toBe(0);
  });
});
