import { describe, expect, it } from 'vitest';
import {
  AT_LEAST,
  countSolutions,
  crosses,
  CUT_OFF,
  DEFAULT_VARIANT,
  edgesOf,
  effort,
  generate,
  HARD_EFFORT,
  HARD_JOINS,
  MEDIUM_STEPS,
  ONE_EXIT,
  SETTLED,
  SIZES,
  solveLogic,
  validate,
  VARIANTS,
  type BridgesPuzzle,
} from './logic';

const make = (size: number, cells: number[], numbers: number[]): BridgesPuzzle => ({
  size,
  cells,
  numbers,
  edges: edgesOf(size, cells),
  solution: [],
  variant: String(size),
  seed: 0,
});

/** Corners of a 3×3 grid, each joined to its two neighbours. */
const ring = (n: number) => make(3, [0, 2, 6, 8], [n, n, n, n]);

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('9', 42)).toEqual(generate('9', 42));
    expect(generate('9', 42).cells).not.toEqual(generate('9', 43).cells);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['7e', '7', '7h', '9e', '9', '9h', '11e', '11', '11h']);
    expect(VARIANTS.find((v) => v.id === '11h')?.label).toBe('11×11 Hard');
    expect(SIZES.map((v) => v.id)).toContain(DEFAULT_VARIANT);
    expect(generate('7h', 3).variant).toBe('7h');
  });

  it('makes the same Medium puzzle for a seed, as the daily challenge needs', () => {
    const p = generate('7', 1);
    expect(p.cells).toEqual([0, 2, 4, 6, 14, 18, 27, 28, 30, 32, 44, 46, 48]);
    expect(p.numbers).toEqual([2, 3, 5, 3, 1, 3, 1, 1, 5, 5, 1, 4, 2]);
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable, consistent and of the right difficulty`, () => {
      const n = parseInt(id, 10);
      // The share of cells that are islands goes up with the difficulty.
      const density = id.endsWith('e') ? 0.17 : id.endsWith('h') ? 0.22 : 0.2;
      for (let seed = 1; seed <= 8; seed++) {
        const p = generate(id, seed);
        expect(p.size).toBe(n);
        expect(p.variant).toBe(id);
        expect(p.numbers).toHaveLength(p.cells.length);
        expect(p.numbers.every((x) => x >= 1 && x <= 8)).toBe(true);
        expect(p.edges).toEqual(edgesOf(n, p.cells));
        expect(p.solution).toHaveLength(p.edges.length);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        const { solved, bridges, steps } = solveLogic(p);
        expect({ solved, bridges }).toEqual({ solved: true, bridges: p.solution });
        // Easy: some island's number always settles its bridges. Medium: at some point none does, and never the
        // "cut off" rule.
        // Hard: the "one group" rule several times, and not solvable without it.
        if (id.endsWith('e')) expect(steps).toEqual([0, 0, 0, 0]);
        else if (id.endsWith('h')) {
          expect(steps[ONE_EXIT] + steps[CUT_OFF]).toBeGreaterThanOrEqual(HARD_JOINS);
          expect(effort(steps)).toBeGreaterThanOrEqual(HARD_EFFORT[n]);
          expect(solveLogic(p, AT_LEAST).solved).toBe(false);
        } else {
          expect(steps[AT_LEAST]).toBeGreaterThanOrEqual(MEDIUM_STEPS[n]);
          expect(steps[CUT_OFF]).toBe(0);
        }
        expect(p.cells.length).toBeGreaterThanOrEqual(Math.round(n * n * density));
        expect(p.cells.length).toBeLessThanOrEqual(Math.round(n * n * (density + 0.07)));
      }
    }, 60_000);
  }
});

describe('edgesOf and crosses', () => {
  it('links facing islands only, never past another island', () => {
    // Row 0: islands at columns 0, 2 and 4; the outer two don't see each other.
    expect(edgesOf(5, [0, 2, 4])).toEqual([[0, 1], [1, 2]]);
  });

  it('detects crossings strictly inside both bridges', () => {
    const p = make(5, [2, 10, 14, 22], [1, 1, 1, 1]);
    expect(p.edges).toEqual([[0, 3], [1, 2]]);
    expect(crosses(5, p.cells, p.edges[0], p.edges[1])).toBe(true);
    expect(crosses(5, p.cells, p.edges[0], p.edges[0])).toBe(false);
  });
});

describe('validate', () => {
  it('accepts a valid joined set of bridges', () => {
    expect(validate(make(5, [0, 2, 4], [1, 2, 1]), [1, 1])).toBe(true);
  });

  it('rejects wrong bridge counts', () => {
    expect(validate(make(5, [0, 2, 4], [1, 2, 1]), [2, 0])).toBe(false);
  });

  it('rejects crossing bridges', () => {
    expect(validate(make(5, [2, 10, 14, 22], [1, 1, 1, 1]), [1, 1])).toBe(false);
  });

  it('rejects separate groups of islands', () => {
    // Every island has two bridges, but they form two separate pairs.
    const p = ring(2);
    expect(p.edges).toEqual([[0, 1], [0, 2], [1, 3], [2, 3]]);
    expect(validate(p, [2, 0, 0, 2])).toBe(false);
    expect(validate(p, [1, 1, 1, 1])).toBe(true);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves a chain by counting alone', () => {
    const p = make(5, [0, 2, 4], [1, 2, 1]);
    expect(solveLogic(p)).toEqual({ solved: true, bridges: [1, 1], steps: [0, 0, 0, 0] });
  });

  it('needs "at least one each way" when no number settles its island', () => {
    // The 3 in the middle of the top row has room for four bridges, so it only says: one to each side.
    const p = make(5, [0, 2, 4, 20, 24], [2, 3, 2, 1, 2]);
    expect(solveLogic(p, SETTLED)).toMatchObject({ solved: false, steps: [0, 0, 0, 0] });
    const res = solveLogic(p);
    expect(res).toMatchObject({ solved: true, bridges: [2, 0, 1, 1, 1] });
    expect(res.steps[AT_LEAST]).toBeGreaterThan(0);
    expect(effort(res.steps)).toBe(res.steps[AT_LEAST]);
  });

  it('needs "one way out" when a joined group could still stay apart', () => {
    const p = make(6, [1, 3, 5, 15, 18, 23, 25, 27, 30, 35], [2, 3, 2, 2, 2, 3, 1, 1, 3, 3]);
    const weaker = solveLogic(p, AT_LEAST);
    expect(weaker.solved).toBe(false);
    const res = solveLogic(p, ONE_EXIT);
    expect(res).toMatchObject({ solved: true, bridges: [1, 1, 1, 1, 1, 1, 0, 2, 2, 0, 1] });
    expect(res.steps[ONE_EXIT]).toBe(1);
    weaker.bridges.forEach((v, e) => v >= 0 && expect(v).toBe(res.bridges[e]));
    expect(countSolutions(p)).toBe(1);
  });

  it('needs "cut off" for a ring of 2s: a double bridge would close off a pair', () => {
    expect(solveLogic(ring(2), ONE_EXIT)).toMatchObject({ solved: false, bridges: [-1, -1, -1, -1] });
    const res = solveLogic(ring(2));
    expect(res).toMatchObject({ solved: true, bridges: [1, 1, 1, 1] });
    expect(res.steps[CUT_OFF]).toBeGreaterThan(0);
  });

  it('rules out closed pairs: only the single ring joins everything', () => {
    // Without the "one group" rule the ring of 2s would have three solutions.
    expect(countSolutions(ring(2))).toBe(1);
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    expect(countSolutions(ring(3))).toBe(2);
    expect(solveLogic(ring(3)).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(make(5, [0, 2, 4], [3, 2, 1]))).toBe(0);
  });

  it('two 1-islands facing each other form a closed pair when others exist', () => {
    // 1 - 1 on the top row with a third island far below: no way to connect all three.
    expect(countSolutions(make(5, [0, 2, 20], [1, 1, 1]))).toBe(0);
  });
});
