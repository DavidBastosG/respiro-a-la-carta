import { describe, expect, it } from 'vitest';
import { edgeCells, edgeCount } from '../masyu/logic';
import {
  clearReplaced,
  coloursOf, countSolutions, DEFAULT_VARIANT, generate, hardLookaheads, type NumberlinkPuzzle, SIZES, solveLogic,
  validate, VARIANTS,
  joinCells,
  joinOf,
  joinTo,
  paintCell,
  pathOf,
} from './logic';

/** Links drawn along the given cell paths. */
const linksFrom = (n: number, paths: number[][]): boolean[] => {
  const links = new Array<boolean>(edgeCount(n)).fill(false);
  for (const path of paths) {
    for (let k = 1; k < path.length; k++) {
      const e = links.findIndex((_, i) => edgeCells(n, i).slice().sort().join() === [path[k - 1], path[k]].sort().join());
      links[e] = true;
    }
  }
  return links;
};

const puzzle = (n: number, ends: Record<number, number>): NumberlinkPuzzle => ({
  size: n,
  pairs: Math.max(...Object.values(ends)),
  ends: Array.from({ length: n * n }, (_, i) => ends[i] ?? 0),
  solution: [],
  links: [],
  variant: String(n),
  seed: 0,
});

// 3×3: pair 2 takes the bottom row, so pair 1 must loop round through the other six cells.
const P3 = puzzle(3, { 0: 1, 1: 1, 6: 2, 8: 2 });
const PATHS_3 = [[0, 3, 4, 5, 2, 1], [6, 7, 8]];

describe('generate', () => {
  it('is deterministic for a seed', () => {
    for (const id of ['6e', '6', '6h']) expect(generate(id, 42)).toEqual(generate(id, 42));
    expect(generate('6', 42).ends).not.toEqual(generate('6', 43).ends);
  });

  it('falls back to the default variant', () => {
    expect(generate('nope', 1).variant).toBe(DEFAULT_VARIANT);
    expect(generate('8h', 1).variant).toBe(DEFAULT_VARIANT);
  });

  it('offers every size at every difficulty, Medium under the bare size', () => {
    expect(VARIANTS.map((v) => v.id)).toEqual(SIZES.flatMap((s) => [`${s.id}e`, s.id, `${s.id}h`]));
    expect(VARIANTS.find((v) => v.id === '7h')?.label).toBe('7×7 Hard');
  });

  for (const { id: size } of SIZES) {
    it(`size ${size}: unique, logically solvable, consistent and of the right difficulty`, () => {
      const n = Number(size);
      // Pairs per puzzle at [Easy, Medium, Hard], added up over the seeds.
      const pairs = ['e', '', 'h'].map((difficulty) => {
        let sum = 0;
        for (let seed = 1; seed <= 8; seed++) {
          const p = generate(size + difficulty, seed);
          expect(p.size).toBe(n);
          expect(p.variant).toBe(size + difficulty);
          expect(p.solution).toHaveLength(n * n);
          expect(p.solution.every((c) => c >= 1 && c <= p.pairs)).toBe(true);
          for (let k = 1; k <= p.pairs; k++) expect(p.ends.filter((x) => x === k)).toHaveLength(2);
          expect(countSolutions(p)).toBe(1);
          expect(validate(p, p.links)).toBe(true);
          expect(coloursOf(p, p.links)).toEqual(p.solution);
          const res = solveLogic(p);
          expect(res).toMatchObject({ solved: true, links: p.links });
          // Easy falls to the plain deductions; they stall on Medium at least once, and on Hard again and again.
          if (difficulty === 'e') expect(solveLogic(p, false)).toMatchObject({ solved: true, lookaheads: 0, open: 0 });
          else expect(solveLogic(p, false).solved).toBe(false);
          if (difficulty === '') expect(res.lookaheads).toBeGreaterThanOrEqual(1);
          if (difficulty === '') expect(res.lookaheads).toBeLessThan(hardLookaheads(n));
          if (difficulty === 'h') expect(res.lookaheads).toBeGreaterThanOrEqual(hardLookaheads(n));
          sum += p.pairs;
        }
        return sum;
      });
      // More pairs make shorter paths: Easy has the most, Hard the fewest.
      expect(pairs[0]).toBeGreaterThan(pairs[1]);
      expect(pairs[1]).toBeGreaterThan(pairs[2]);
    }, 120_000);
  }
});

describe('validate', () => {
  it('accepts paths that connect every pair and cover the grid', () => {
    expect(validate(P3, linksFrom(3, PATHS_3))).toBe(true);
    expect(coloursOf(P3, linksFrom(3, PATHS_3))).toEqual([1, 1, 1, 1, 1, 1, 2, 2, 2]);
  });

  it('rejects uncovered cells', () => {
    expect(validate(P3, linksFrom(3, [[0, 3, 4, 5, 2, 1], [6, 7]]))).toBe(false);
  });

  it('rejects paths that connect the wrong ends', () => {
    expect(validate(P3, linksFrom(3, [[0, 3, 4, 7, 6], [1, 2, 5, 8]]))).toBe(false);
  });

  it('rejects a loop left over beside valid paths', () => {
    // 4×4: pair 1 across the top, and the 2×... lower block forms a closed loop instead of a path.
    const p = puzzle(4, { 0: 1, 3: 1 });
    const links = linksFrom(4, [[0, 1, 2, 3], [4, 5, 9, 8], [6, 7, 11, 10]]);
    expect(validate(p, links)).toBe(false);
  });
});

describe('solveLogic and countSolutions', () => {
  it('counts one solution for the 3×3 and finds it by deduction', () => {
    expect(countSolutions(P3)).toBe(1);
    expect(solveLogic(P3)).toEqual({ solved: true, links: linksFrom(3, PATHS_3), lookaheads: 0, open: 0 });
  });

  it('counts 2 for an ambiguous puzzle and does not guess it', () => {
    // One pair on the top corners of a 3×3 board can fill it by going round either way.
    const p = puzzle(3, { 0: 1, 2: 1 });
    expect(countSolutions(p)).toBe(2);
    expect(solveLogic(p, false).solved).toBe(false);
  });

  it('reports 0 for an impossible puzzle', () => {
    // Opposite corners of a 2×2 board: the path cannot also cover the other two cells.
    expect(countSolutions(puzzle(2, { 0: 1, 3: 1 }))).toBe(0);
  });
});

describe('pathOf', () => {
  // The two 1s are side by side; the 2s are the other two corners.
  const p = { size: 3, pairs: 2, ends: [1, 1, 0, 0, 0, 0, 2, 0, 2] };
  it('takes one path through every square of the colour', () => {
    expect(pathOf(p, [1, 1, 0, 1, 1, 0, 2, 2, 2], 1)).not.toBeNull();
    expect(pathOf(p, [1, 1, 0, 1, 1, 0, 2, 2, 2], 2)).not.toBeNull();
  });
  it('refuses branches, loose squares and gaps', () => {
    expect(pathOf(p, [1, 1, 0, 0, 1, 0, 2, 0, 2], 1)).toBeNull();
    expect(pathOf(p, [1, 1, 0, 0, 0, 1, 2, 0, 2], 1)).toBeNull();
    expect(pathOf(p, [1, 1, 0, 0, 0, 0, 2, 0, 2], 2)).toBeNull();
  });
  it('accepts every path of a solution, even one that touches itself', () => {
    for (const { id } of VARIANTS) {
      const q = generate(id, 7);
      for (let k = 1; k <= q.pairs; k++) expect(pathOf(q, q.solution, k)).not.toBeNull();
    }
  });
});

describe('clearReplaced', () => {
  it('clears what is left of the path a new one replaces, and nothing else', () => {
    // 1 on the top corners; the first try goes down from the left one, the second goes right.
    const p = { size: 3, pairs: 1, ends: [1, 0, 1, 0, 0, 0, 0, 0, 0] };
    const tried = { cells: [1, 0, 1, 1, 1, 0, 0, 0, 1], joins: [joinOf(0, 3), joinOf(3, 4)] };
    const next = joinTo(p, paintCell(p, tried, 1, 1), 0, 1);
    expect(next.joins).toEqual([joinOf(3, 4), joinOf(0, 1)]);
    expect(clearReplaced(p, tried, next, 1).cells).toEqual([1, 1, 1, 0, 0, 0, 0, 0, 1]);
  });
});

describe('paintCell and joinTo', () => {
  const p = { size: 3, pairs: 2, ends: [1, 0, 0, 0, 0, 1, 2, 0, 2] };
  const blank = { cells: p.ends, joins: [] as number[] };
  const draw = (path: number[], from = blank) =>
    path.slice(1).reduce((d, c, k) => joinTo(p, paintCell(p, d, c, d.cells[path[k]]), path[k], c), from);

  it('joins the squares of a stroke in order', () => {
    const d = draw([0, 1, 4, 5]);
    expect(d.cells).toEqual([1, 1, 0, 0, 1, 1, 2, 0, 2]);
    expect(d.joins.map((e) => joinCells(3, e))).toEqual([[0, 1], [1, 4], [4, 5]]);
  });
  it('never paints over a number', () => {
    expect(paintCell(p, blank, 6, 1)).toBe(blank);
  });
  it('drops the lines of a square that is cleared or takes another colour', () => {
    const d = paintCell(p, draw([0, 1, 4, 5]), 4, 0);
    expect(d.joins).toEqual([joinOf(0, 1)]);
  });
  it('leads a new branch from the side of a path that comes from a number', () => {
    const d = draw([1, 2], draw([0, 1, 4]));
    expect(d.joins).toEqual([joinOf(0, 1), joinOf(1, 2)]);
  });
  it('joins only neighbours of one colour', () => {
    expect(joinTo(p, blank, 5, 6)).toBe(blank);
    expect(joinTo(p, blank, 5, 8)).toBe(blank);
  });
});
