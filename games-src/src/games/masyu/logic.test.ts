import { describe, expect, it } from 'vitest';
import {
  BLACK,
  countSolutions,
  DEFAULT_VARIANT,
  edgeCount,
  generate,
  HARD_LOOKAHEADS,
  hEdge,
  type MasyuPuzzle,
  NONE,
  RULES,
  SIZES,
  solveLogic,
  validate,
  vEdge,
  VARIANTS,
  WHITE,
  edgeCells,
  pearlBroken,
} from './logic';

const edges = (n: number, on: number[]): boolean[] => {
  const out = new Array<boolean>(edgeCount(n)).fill(false);
  on.forEach((e) => (out[e] = true));
  return out;
};

const puzzle = (n: number, pearls: Record<number, number>): MasyuPuzzle => ({
  size: n,
  pearls: Array.from({ length: n * n }, (_, i) => pearls[i] ?? NONE),
  solution: [],
  variant: String(n),
  seed: 0,
});

/** The outer ring of a 3×3 board. */
const RING = edges(3, [hEdge(3, 0, 0), hEdge(3, 0, 1), hEdge(3, 2, 0), hEdge(3, 2, 1), vEdge(3, 0, 0), vEdge(3, 1, 0), vEdge(3, 0, 2), vEdge(3, 1, 2)]);

const FIXTURE: MasyuPuzzle = {
  size: 6,
  pearls: '002000000000000020100110100000001000'.split('').map(Number),
  solution: '110011000010110001110010011100101011011011100001101000100100'.split('').map((x) => x === '1'),
  variant: '6',
  seed: 0,
};

const SEEDS = [1, 2, 3, 4, 5];
const cache = new Map<string, MasyuPuzzle>();
/** `generate`, remembering the puzzles so the difficulty tests can compare the ones already checked. */
const generated = (id: string, seed: number): MasyuPuzzle => {
  const key = `${id}:${seed}`;
  if (!cache.has(key)) cache.set(key, generate(id, seed));
  return cache.get(key)!;
};

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('7', 42)).toEqual(generate('7', 42));
    expect(generate('7', 42).pearls).not.toEqual(generate('7', 43).pearls);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
    expect(generate('9h', 1)).toEqual(generated(DEFAULT_VARIANT, 1));
  });

  it('offers every size at three difficulties', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['6e', '6', '6h', '7e', '7', '7h', '8e', '8', '8h']);
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable and consistent`, () => {
      for (const seed of SEEDS) {
        const p = generated(id, seed);
        const n = parseInt(id);
        expect(p.variant).toBe(id);
        expect(p.size).toBe(n);
        expect(p.pearls).toHaveLength(n * n);
        expect(p.solution).toHaveLength(edgeCount(n));
        expect(p.pearls.filter(Boolean).length).toBeGreaterThanOrEqual(3);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        expect(solveLogic(p)).toMatchObject({ solved: true, loop: p.solution });
      }
    }, 120_000);
  }
});

describe('difficulty', () => {
  for (const { id } of SIZES) {
    it(`size ${id}: Easy never needs lookahead, Medium needs it but less often than Hard, Hard often enough`, () => {
      const target = HARD_LOOKAHEADS[Number(id)];
      for (const seed of SEEDS) {
        const easy = generated(`${id}e`, seed);
        expect(solveLogic(easy, RULES)).toEqual({ solved: true, loop: easy.solution, lookaheads: 0 });
        const medium = generated(id, seed);
        expect(solveLogic(medium, RULES).solved).toBe(false);
        expect(solveLogic(medium).lookaheads).toBeGreaterThanOrEqual(1);
        expect(solveLogic(medium).lookaheads).toBeLessThan(target);
        const hard = generated(`${id}h`, seed);
        expect(solveLogic(hard, RULES).solved).toBe(false);
        expect(solveLogic(hard).lookaheads).toBeGreaterThanOrEqual(target);
      }
    }, 120_000);
  }
});

describe('validate', () => {
  it('accepts a single loop and the pearls it satisfies', () => {
    expect(validate(puzzle(3, {}), RING)).toBe(true);
    expect(validate(puzzle(3, { 0: BLACK, 2: BLACK, 6: BLACK, 8: BLACK }), RING)).toBe(true);
    expect(validate(puzzle(3, { 1: WHITE }), RING)).toBe(true);
  });

  it('rejects pearls off the loop or of the wrong kind', () => {
    expect(validate(puzzle(3, { 4: WHITE }), RING)).toBe(false);
    expect(validate(puzzle(3, { 1: BLACK }), RING)).toBe(false);
    expect(validate(puzzle(3, { 0: WHITE }), RING)).toBe(false);
  });

  it('rejects a black pearl whose neighbours do not continue straight', () => {
    // A small 2×2 square: its corners are turns, but the loop turns again right after.
    const square = edges(3, [hEdge(3, 0, 0), hEdge(3, 1, 0), vEdge(3, 0, 0), vEdge(3, 0, 1)]);
    expect(validate(puzzle(3, {}), square)).toBe(true);
    expect(validate(puzzle(3, { 0: BLACK }), square)).toBe(false);
  });

  it('rejects a white pearl when the loop goes straight on both sides', () => {
    // A 2×4 rectangle: the white pearl in the middle of a long side has turns at neither neighbour.
    const rect = edges(4, [hEdge(4, 0, 0), hEdge(4, 0, 1), hEdge(4, 0, 2), hEdge(4, 1, 0), hEdge(4, 1, 1), hEdge(4, 1, 2), vEdge(4, 0, 0), vEdge(4, 0, 3)]);
    expect(validate(puzzle(4, {}), rect)).toBe(true);
    expect(validate(puzzle(4, { 1: WHITE }), rect)).toBe(true);
    const long = edges(5, [hEdge(5, 0, 0), hEdge(5, 0, 1), hEdge(5, 0, 2), hEdge(5, 0, 3), hEdge(5, 1, 0), hEdge(5, 1, 1), hEdge(5, 1, 2), hEdge(5, 1, 3), vEdge(5, 0, 0), vEdge(5, 0, 4)]);
    expect(validate(puzzle(5, { 2: WHITE }), long)).toBe(false);
  });

  it('rejects two separate loops and an empty board', () => {
    const two = edges(5, [hEdge(5, 0, 0), hEdge(5, 1, 0), vEdge(5, 0, 0), vEdge(5, 0, 1), hEdge(5, 3, 3), hEdge(5, 4, 3), vEdge(5, 3, 3), vEdge(5, 3, 4)]);
    expect(validate(puzzle(5, {}), two)).toBe(false);
    expect(validate(puzzle(3, {}), edges(3, []))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('four black corners force the outer ring', () => {
    const p = puzzle(3, { 0: BLACK, 2: BLACK, 6: BLACK, 8: BLACK });
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toEqual({ solved: true, loop: RING, lookaheads: 0 });
  });

  it('solves a stored puzzle', () => {
    expect(countSolutions(FIXTURE)).toBe(1);
    expect(solveLogic(FIXTURE)).toMatchObject({ solved: true, loop: FIXTURE.solution });
  });

  it('leaves lookahead out at the rules level', () => {
    // Four white pearls in a row can't share one straight line, which only shows by trying it.
    const p = puzzle(6, { 13: WHITE, 14: WHITE, 15: WHITE, 16: WHITE });
    const loop = (maxLevel?: number) => solveLogic(p, maxLevel).loop;
    expect(loop(RULES)[vEdge(6, 1, 1)]).toBe(false);
    expect(loop()[vEdge(6, 1, 1)]).toBe(true);
    expect(solveLogic(p).lookaheads).toBeGreaterThan(0);
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = puzzle(3, { 1: WHITE });
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(puzzle(3, { 4: BLACK }))).toBe(0);
  });
});

describe('pearlBroken', () => {
  const n = 6;
  /** Lines through the given cells, in order. */
  const draw = (...cells: number[]) => {
    const line = new Array<boolean>(edgeCount(n)).fill(false);
    for (let k = 1; k < cells.length; k++) {
      const pair = [cells[k - 1], cells[k]].sort((a, b) => a - b).join();
      line[line.findIndex((_, e) => edgeCells(n, e).join() === pair)] = true;
    }
    return line;
  };
  const pearlAt = (i: number, kind: number) => ({ size: n, pearls: Array.from({ length: n * n }, (_, j) => (j === i ? kind : NONE)) });

  it('marks a black pearl that is passed straight or turns again right next to it', () => {
    const p = pearlAt(0, BLACK);
    expect(pearlBroken(p, draw(2, 1, 0, 6, 12), 0)).toBe(false);
    expect(pearlBroken(p, draw(1, 0, 6), 0)).toBe(false);
    expect(pearlBroken(p, draw(7, 1, 0), 0)).toBe(true);
    expect(pearlBroken(pearlAt(1, BLACK), draw(0, 1, 2), 1)).toBe(true);
  });
  it('marks a white pearl that is turned on or has straight lines on both sides', () => {
    const p = pearlAt(2, WHITE);
    expect(pearlBroken(p, draw(1, 2, 3), 2)).toBe(false);
    expect(pearlBroken(p, draw(0, 1, 2, 3, 9), 2)).toBe(false);
    expect(pearlBroken(p, draw(0, 1, 2, 3, 4), 2)).toBe(true);
    expect(pearlBroken(p, draw(1, 2, 8), 2)).toBe(true);
  });
  it('never marks a pearl on the solution', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const p = generate('6e', seed);
      p.pearls.forEach((kind, i) => kind !== NONE && expect(pearlBroken(p, p.solution, i)).toBe(false));
    }
  });
});
