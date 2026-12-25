import { describe, expect, it } from 'vitest';
import {
  area, cellsOf, countSolutions, DEFAULT_VARIANT, generate, HARD_LOOKAHEADS, OVERLAP, PLACE, REACH, type Rect, type ShikakuPuzzle,
  SIZES, solveLogic, validate, VARIANTS,
} from './logic';

const puzzle = (n: number, clues: number[]): ShikakuPuzzle => ({ size: n, clues, rects: [], variant: String(n), seed: 0 });

// 3×3: a 2×2 block, a strip of two beside it and a strip of three below.
const P3 = puzzle(3, [4, 0, 2, 0, 0, 0, 0, 3, 0]);
const RECTS_3: Rect[] = [[0, 0, 1, 1], [0, 2, 1, 2], [2, 0, 2, 2]];

const SEEDS = Array.from({ length: 8 }, (_, k) => k + 1);

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['6e', '6', '6h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('6', 42).clues).not.toEqual(generate('6', 43).clues);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap(({ id }) => [`${id}e`, id, `${id}h`]));
    expect(VARIANTS.find((v) => v.id === '10h')).toMatchObject({ label: '10×10 Hard', size: 10 });
  });

  for (const { id, size, maxArea } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable, consistent and of the right difficulty`, () => {
      for (const seed of SEEDS) {
        const p = generate(id, seed);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(size);
        expect(p.clues).toHaveLength(size * size);
        // The rectangles tile the grid, and each holds its own area as its only number.
        expect(validate(p, p.rects)).toBe(true);
        expect(p.rects.reduce((sum, r) => sum + area(r), 0)).toBe(size * size);
        expect(p.clues.filter(Boolean)).toHaveLength(p.rects.length);
        for (const rect of p.rects) {
          expect(area(rect)).toBeLessThanOrEqual(maxArea);
          expect(cellsOf(rect, size).map((i) => p.clues[i]).filter(Boolean)).toEqual([area(rect)]);
        }
        expect(countSolutions(p)).toBe(1);
        const res = solveLogic(p);
        expect(res.solved).toBe(true);
        expect([...res.rects].sort()).toEqual([...p.rects].sort());
        // Easy falls to the two simplest techniques, Medium needs overlaps, and Hard lookahead on top.
        if (id.endsWith('e')) expect(solveLogic(p, REACH).solved).toBe(true);
        else expect(solveLogic(p, REACH).solved).toBe(false);
        if (id.endsWith('h')) {
          expect(solveLogic(p, OVERLAP).solved).toBe(false);
          expect(res.lookaheads).toBeGreaterThanOrEqual(1);
        } else {
          expect(solveLogic(p, OVERLAP)).toMatchObject({ solved: true, lookaheads: 0 });
        }
      }
    }, 120_000);
  }

  for (const { id } of SIZES) {
    it(`size ${id}: Hard usually needs lookahead as often as it aims for`, () => {
      const reached = SEEDS.filter((seed) => solveLogic(generate(`${id}h`, seed)).lookaheads >= HARD_LOOKAHEADS[id]);
      expect(reached.length).toBeGreaterThanOrEqual(SEEDS.length / 2);
    }, 120_000);
  }
});

describe('validate', () => {
  it('accepts rectangles that tile the grid with one matching number each', () => {
    expect(validate(P3, RECTS_3)).toBe(true);
  });

  it('rejects uncovered cells and overlaps', () => {
    expect(validate(P3, RECTS_3.slice(0, 2))).toBe(false);
    expect(validate(P3, [...RECTS_3, [1, 1, 1, 1]])).toBe(false);
  });

  it('rejects a rectangle of the wrong area, with two numbers or with none', () => {
    // The 4 as a strip of three, leaving a single cell without a number.
    expect(validate(P3, [[0, 0, 0, 1], [1, 0, 1, 1], [0, 2, 1, 2], [2, 0, 2, 2]])).toBe(false);
    expect(validate(puzzle(2, [2, 2, 0, 0]), [[0, 0, 1, 1]])).toBe(false);
    expect(validate(puzzle(2, [4, 0, 0, 0]), [[0, 0, 0, 1], [1, 0, 1, 1]])).toBe(false);
  });

  it('rejects rectangles that leave the grid', () => {
    expect(validate(puzzle(2, [4, 0, 0, 0]), [[0, 0, 1, 2]])).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('places rectangles that fit only one way', () => {
    expect(countSolutions(P3)).toBe(1);
    expect(solveLogic(P3, PLACE)).toMatchObject({ solved: true, rects: RECTS_3, lookaheads: 0 });
  });

  it('gives a cell only one number can reach to that number', () => {
    // 4×4: every number has several rectangles to choose from, but only the 6 on the left reaches the top-left corner.
    // prettier-ignore
    const p = puzzle(4, [
      0, 0, 0, 6,
      0, 0, 0, 0,
      6, 0, 0, 0,
      0, 2, 2, 0,
    ]);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p, PLACE).solved).toBe(false);
    expect(solveLogic(p, REACH)).toMatchObject({ solved: true, rects: [[0, 2, 2, 3], [0, 0, 2, 1], [3, 0, 3, 1], [3, 2, 3, 3]] });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    // Two 2s on opposite corners of a 2×2: both strips across or both strips down.
    const p = puzzle(2, [2, 0, 0, 2]);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle(2, [3, 0, 0, 0]))).toBe(0);
    expect(countSolutions(puzzle(2, [0, 0, 0, 0]))).toBe(0);
    expect(solveLogic(puzzle(2, [3, 0, 0, 0])).solved).toBe(false);
  });
});
