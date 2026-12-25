import { describe, expect, it } from 'vitest';
import {
  countSolutions,
  DEFAULT_VARIANT,
  generate,
  HARD_FLEET_STEPS,
  MIDDLE,
  RIGHT,
  SHAPES,
  SINGLE,
  SIZES,
  solveLogic,
  UNKNOWN,
  validate,
  VARIANTS,
  WATER,
  type BattleshipsPuzzle,
  isEnd,
  LEFT,
  openSides,
  pieceAt,
  TOP,
} from './logic';

/** Builds a puzzle from rows of `#` (ship) and `.`; `givens` maps cell index → revealed piece. */
const make = (rows: string[], fleet: number[], givens: Record<number, number> = {}): BattleshipsPuzzle => {
  const n = rows.length;
  const solution = rows.join('').split('').map((ch) => ch === '#');
  return {
    size: n,
    fleet,
    rowCounts: rows.map((r) => r.split('').filter((ch) => ch === '#').length),
    colCounts: Array.from({ length: n }, (_, c) => rows.filter((r) => r[c] === '#').length),
    givens: Array.from({ length: n * n }, (_, i) => givens[i] ?? UNKNOWN),
    solution,
    variant: String(n),
    seed: 0,
  };
};

const FIXTURE = make(['......', '##.###', '......', '#.....', '..#.##', '#.....'], [3, 2, 1, 0], { 26: SINGLE, 29: RIGHT });

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('8', 42)).toEqual(generate('8', 42));
    expect(generate('8', 42).solution).not.toEqual(generate('8', 43).solution);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['6e', '6', '6h', '8e', '8', '8h', '10e', '10', '10h']);
    expect(VARIANTS.find((v) => v.id === '10h')).toMatchObject({ label: '10×10 Hard', size: 10, fleet: [4, 3, 2, 1] });
    expect(SIZES.map((v) => v.id)).toContain(DEFAULT_VARIANT);
    expect(generate('6h', 3).variant).toBe('6h');
  });

  it('lays ships both ways', () => {
    const upright = (p: BattleshipsPuzzle) => p.solution.some((ship, i) => ship && p.solution[i + p.size]);
    const flat = (p: BattleshipsPuzzle) => p.solution.some((ship, i) => ship && (i + 1) % p.size > 0 && p.solution[i + 1]);
    const puzzles = [1, 2, 3, 4, 5, 6].map((seed) => generate('8', seed));
    expect(puzzles.some(upright)).toBe(true);
    expect(puzzles.some(flat)).toBe(true);
  });

  for (const { id, size, fleet } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable, consistent and of the right difficulty`, () => {
      for (let seed = 1; seed <= (id.endsWith('h') ? 5 : 15); seed++) {
        const p = generate(id, seed);
        expect(p.size).toBe(size);
        expect(p.variant).toBe(id);
        expect(p.fleet).toEqual(fleet);
        expect(p.givens).toHaveLength(size * size);
        expect(p.solution.filter(Boolean)).toHaveLength(fleet.reduce((sum, count, k) => sum + count * (k + 1), 0));
        expect(p.givens.some(Boolean)).toBe(true);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        const res = solveLogic(p);
        expect(res).toMatchObject({ solved: true, ships: p.solution });
        // Easy shows ship parts and never needs the fleet; Hard shows water only and needs the fleet repeatedly.
        if (id.endsWith('e')) {
          expect(p.givens.includes(WATER)).toBe(false);
          expect(solveLogic(p, SHAPES)).toMatchObject({ solved: true, fleetSteps: 0 });
        } else if (id.endsWith('h')) {
          expect(p.givens.every((g) => g === UNKNOWN || g === WATER)).toBe(true);
          expect(res.fleetSteps).toBeGreaterThanOrEqual(HARD_FLEET_STEPS[size]);
          expect(solveLogic(p, SHAPES).solved).toBe(false);
        }
      }
    }, 60_000);
  }

  it('reveals more ship parts the easier the puzzle', () => {
    const parts = (id: string) => [1, 2, 3, 4, 5, 6, 7, 8].reduce((sum, seed) => sum + generate(id, seed).givens.filter((g) => g > WATER).length, 0);
    expect(parts('8e')).toBeGreaterThan(parts('8'));
    expect(parts('8')).toBeGreaterThan(0);
  });
});

describe('validate', () => {
  it('accepts the intended fleet', () => {
    expect(validate(FIXTURE, FIXTURE.solution)).toBe(true);
  });

  it('rejects ships that touch diagonally', () => {
    const p = make(['#.', '.#'], [2, 0]);
    expect(validate(p, p.solution)).toBe(false);
  });

  it('rejects bent ships', () => {
    const p = make(['##', '#.'], [0, 0, 1]);
    expect(validate(p, p.solution)).toBe(false);
  });

  it('rejects a wrong fleet or wrong counts', () => {
    expect(validate({ ...FIXTURE, fleet: [3, 1, 2, 0] }, FIXTURE.solution)).toBe(false);
    expect(validate({ ...FIXTURE, rowCounts: [0, 4, 1, 1, 3, 1] }, FIXTURE.solution)).toBe(false);
  });

  it('rejects grids that contradict a revealed cell', () => {
    expect(validate({ ...FIXTURE, givens: FIXTURE.givens.map((g, i) => (i === 0 ? WATER : g)) }, FIXTURE.solution)).toBe(true);
    expect(validate({ ...FIXTURE, givens: FIXTURE.givens.map((g, i) => (i === 6 ? WATER : g)) }, FIXTURE.solution)).toBe(false);
    expect(validate({ ...FIXTURE, givens: FIXTURE.givens.map((g, i) => (i === 6 ? MIDDLE : g)) }, FIXTURE.solution)).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves a puzzle from counts and revealed pieces', () => {
    expect(countSolutions(FIXTURE)).toBe(1);
    expect(solveLogic(FIXTURE)).toEqual({ solved: true, ships: FIXTURE.solution, fleetSteps: 0 });
    expect(solveLogic(FIXTURE, SHAPES).solved).toBe(true);
  });

  it('needs the fleet when counts and shapes get stuck, whichever way the ships lie', () => {
    const rows = ['#...#.', '......', '......', '.###.#', '......', '.##.##'];
    const turned = rows.map((_, c) => rows.map((row) => row[c]).join(''));
    const flat = make(rows, [3, 2, 1, 0], { 2: WATER, 5: WATER, 30: WATER, 33: WATER });
    const upright = make(turned, [3, 2, 1, 0], { 12: WATER, 30: WATER, 5: WATER, 23: WATER });
    for (const p of [flat, upright]) {
      const weaker = solveLogic(p, SHAPES);
      expect(weaker.solved).toBe(false);
      weaker.ships.forEach((ship, i) => ship && expect(p.solution[i]).toBe(true));
      expect(solveLogic(p)).toEqual({ solved: true, ships: p.solution, fleetSteps: 3 });
      expect(countSolutions(p)).toBe(1);
    }
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    const p = make(['#.#.', '....', '##..', '....'], [2, 1, 0, 0]);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('a revealed single clears its surroundings', () => {
    const p = { ...make(['....', '.#..', '....', '...#'], [2, 0, 0, 0]), givens: [0, 0, 0, 0, 0, SINGLE, ...new Array(10).fill(0)] };
    const { ships } = solveLogic(p);
    expect(ships.slice(0, 3)).toEqual([false, false, false]);
    expect(ships[5]).toBe(true);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions({ ...FIXTURE, colCounts: [3, 1, 1, 1, 2, 3] })).toBe(0);
  });
});

describe('revealed pieces', () => {
  it('say where their ship can go on', () => {
    expect(openSides(SINGLE)).toEqual([false, false, false, false]);
    expect(openSides(TOP)).toEqual([false, true, false, false]);
    expect(openSides(MIDDLE)).toEqual([true, true, true, true]);
    expect(openSides(UNKNOWN)).toEqual([true, true, true, true]);
    expect([SINGLE, TOP, RIGHT, MIDDLE, UNKNOWN].map(isEnd)).toEqual([false, true, true, false, false]);
  });
  it('agree with the ships they are read from', () => {
    const ships = [true, true, true, false, false, false, true, false, false];
    expect([0, 1, 2, 6].map((i) => pieceAt(3, ships, i))).toEqual([LEFT, MIDDLE, RIGHT, SINGLE]);
  });
});
