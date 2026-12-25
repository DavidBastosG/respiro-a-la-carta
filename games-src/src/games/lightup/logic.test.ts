import { describe, expect, it } from 'vitest';
import {
  BLANK,
  countSolutions,
  DEFAULT_VARIANT,
  EASY_STUCK,
  generate,
  HARD_STUCK,
  type LightUpPuzzle,
  sight,
  SIZES,
  solveLogic,
  validate,
  VARIANTS,
  WHITE,
} from './logic';

/** Rows: `.` floor, `*` floor with a bulb (the solution), `#` blank wall, digit = numbered wall. */
const parse = (rows: string[]): LightUpPuzzle => {
  const cells = rows.join('').split('');
  return {
    size: rows.length,
    clues: cells.map((ch) => (ch === '.' || ch === '*' ? WHITE : ch === '#' ? BLANK : Number(ch))),
    solution: cells.map((ch) => ch === '*'),
    variant: String(rows.length),
    seed: 0,
  };
};

const FIXTURE = ['*.0.*.', '#*1.#.', '##.*..', '*#.1.*', '.1*.0.', '.0.*..'];

describe('generate', () => {
  it('is deterministic for a seed', () => {
    expect(generate('8', 42)).toEqual(generate('8', 42));
    expect(generate('8', 42).clues).not.toEqual(generate('8', 43).clues);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(['6e', '6', '6h', '8e', '8', '8h', '10e', '10', '10h']);
    expect(VARIANTS).toHaveLength(SIZES.length * 3);
    expect(VARIANTS.find((v) => v.id === '8h')?.label).toBe('8×8 Hard');
  });

  for (const { id } of VARIANTS) {
    it(`variant ${id}: unique, logically solvable, consistent and of the right difficulty`, () => {
      // A Hard puzzle is the pick of several, so fewer of them.
      for (let seed = 1; seed <= (id.endsWith('h') ? 3 : 6); seed++) {
        const p = generate(id, seed);
        const n = parseInt(id, 10);
        expect(p.size).toBe(n);
        expect(p.variant).toBe(id);
        expect(p.clues).toHaveLength(n * n);
        expect(p.clues.every((c) => c >= WHITE && c <= 4)).toBe(true);
        expect(p.solution).toHaveLength(n * n);
        expect(countSolutions(p)).toBe(1);
        expect(validate(p, p.solution)).toBe(true);
        const result = solveLogic(p);
        expect(result).toMatchObject({ solved: true, bulbs: p.solution });
        // Easy keeps most numbers and they nearly do the job; on Hard they run dry again and again.
        if (id.endsWith('e')) {
          const walls = p.clues.filter((c) => c !== WHITE).length;
          expect(p.clues.filter((c) => c >= 0).length).toBeGreaterThan(walls * 0.7 - 1);
          expect(result.stuck).toBeLessThanOrEqual(EASY_STUCK);
        } else if (id.endsWith('h')) {
          expect(result.stuck).toBeGreaterThanOrEqual(HARD_STUCK[n]);
        }
      }
    }, 60_000);
  }
});

describe('sight', () => {
  it('stops at walls and includes the cell itself', () => {
    const p = parse(['..#.', '....', '....', '....']);
    expect(sight(4, p.clues, 0).sort((a, b) => a - b)).toEqual([0, 1, 4, 8, 12]);
    expect(sight(4, p.clues, 3).sort((a, b) => a - b)).toEqual([3, 7, 11, 15]);
  });
});

describe('validate', () => {
  const p = parse(FIXTURE);

  it('accepts the intended solution', () => {
    expect(validate(p, p.solution)).toBe(true);
  });

  it('rejects bulbs that see each other', () => {
    const grid = p.solution.slice();
    grid[1] = true; // (0,1) now sees the bulb at (0,0)
    expect(validate(p, grid)).toBe(false);
  });

  it('rejects unlit cells', () => {
    const grid = p.solution.slice();
    grid[26] = false; // drop the bulb at (4,2): its cells go dark
    expect(validate(p, grid)).toBe(false);
  });

  it('rejects wrong wall counts and bulbs on walls', () => {
    const wall = p.solution.slice();
    wall[2] = true;
    expect(validate(p, wall)).toBe(false);
    expect(validate(p, new Array(36).fill(false))).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('solves a puzzle with numbers by propagation alone', () => {
    const p = parse(FIXTURE);
    expect(countSolutions(p)).toBe(1);
    expect(solveLogic(p)).toMatchObject({ solved: true, bulbs: p.solution });
  });

  it('counts the times the wall numbers run dry', () => {
    // The 1 puts the bulb beside it without further thought.
    expect(solveLogic(parse(['.*1', '###', '###']))).toMatchObject({ solved: true, stuck: 0 });
    // The 0 only says where the bulb isn't: that cell is dark until the other end of the row lights it.
    const p = parse(['*.0', '###', '###']);
    expect(solveLogic(p)).toEqual({ solved: true, bulbs: p.solution, stuck: 1 });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    // Two bulbs on either diagonal of an empty 2×2 light everything.
    const p = parse(['..', '..']);
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    expect(countSolutions(parse(['4.', '..']))).toBe(0);
  });

  it('a 0 wall keeps its neighbours dark of bulbs, and a lone cell needs its own bulb', () => {
    const p = parse(['0#', '..']);
    const { bulbs } = solveLogic(p);
    expect(bulbs[2]).toBe(false);
    expect(countSolutions(parse(['#.#', '###']))).toBe(1);
  });
});
