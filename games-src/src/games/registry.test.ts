import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { firstVariant } from '../core/util';
import { GENERATORS } from './generators';
import { GAMES } from './registry';

const folders = readdirSync(new URL('.', import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

describe('the games', () => {
  // A game is its folder: the generator, the rules and the Spanish text are found by the folder's name.
  it('are each a folder named after their id, and all on the menu', () => {
    expect(GAMES.map((g) => g.id).sort()).toEqual(folders);
  });

  it('each have a generator', () => {
    expect(Object.keys(GENERATORS).sort()).toEqual(folders);
    for (const id of folders) expect(typeof GENERATORS[id], id).toBe('function');
  });

  it('each have a README.md and a screenshot', () => {
    for (const id of folders) {
      expect(existsSync(new URL(`./${id}/README.md`, import.meta.url)), id).toBe(true);
      expect(existsSync(new URL(`./${id}/screenshot.png`, import.meta.url)), id).toBe(true);
    }
  });

  it.each(GAMES.map((g) => [g.id, g] as const))('%s offers distinct variants and starts on one of them', (_, game) => {
    const ids = game.variants.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(game.defaultVariant);
  });

  it.each(GAMES.map((g) => [g.id, g] as const))('%s starts a newcomer on an easy variant', (_, game) => {
    const first = firstVariant(game);
    expect(game.variants.map((v) => v.id)).toContain(first);
    expect(first).toMatch(/e$|^easy$/);
  });
});

/** The player's state once every one of these puzzles is solved, by the shape of its solution. */
const SOLVED: Record<string, (p: any) => unknown> = {
  ...Object.fromEntries(
    ['calcudoku', 'fillomino', 'futoshiki', 'jigsaw', 'kakuro', 'killer', 'skyscrapers', 'sudoku', 'suguru'].map((id) => [id, (p: any) => ({ values: p.solution, notes: [] })]),
  ),
  ...Object.fromEntries(
    ['hitori', 'kuromasu', 'lightup', 'norinori', 'nurikabe', 'tents', 'thermometers'].map((id) => [id, (p: any) => ({ cells: p.solution.map(Number) })]),
  ),
  mosaic: (p) => ({ cells: p.solution.map((on: boolean) => (on ? 1 : 2)) }),
  battleships: (p) => ({ cells: p.solution.map((on: boolean) => (on ? 2 : 1)) }),
  nonogram: (p) => ({ cells: p.solution }),
  balance: (p) => ({ cells: p.solution }),
  binairo: (p) => ({ cells: p.solution }),
  numberlink: (p) => ({ cells: p.solution }),
  bridges: (p) => ({ bridges: p.solution }),
  dominosa: (p) => ({ edges: p.solution.map(Number) }),
  masyu: (p) => ({ edges: p.solution.map(Number) }),
  slitherlink: (p) => ({ edges: [...p.solution.h, ...p.solution.v].map(Number) }),
  trail: (p) => ({ links: p.links.map(Number) }),
  shikaku: (p) => ({ rects: p.rects }),
};

describe('a board that looks done', () => {
  const games = GAMES.filter((g) => g.looksDone);

  it.each(games.map((g) => [g.id, g] as const))('is not a new one in %s, and is a solved one', (id, game) => {
    const puzzle = GENERATORS[id](firstVariant(game), 7);
    expect(game.looksDone!(puzzle, game.newState(puzzle))).toBeFalsy();
    if (!SOLVED[id]) return;
    expect(game.isSolved(puzzle, SOLVED[id](puzzle)), 'solved').toBe(true);
    expect(game.looksDone!(puzzle, SOLVED[id](puzzle)), 'looks done').toBeTruthy();
  });
});
