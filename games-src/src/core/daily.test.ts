import { describe, expect, it } from 'vitest';
import { GENERATORS } from '../games/generators';
import { GAMES } from '../games/registry';
import { DAILY_GAMES, dailyGame, dailyNumber, dailySeed, shareText } from './daily';

describe('daily challenge', () => {
  it('numbers the days from the first one, by the local calendar', () => {
    expect(dailyNumber(new Date(2026, 11, 14, 0, 1))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 14, 23, 59))).toBe(1);
    expect(dailyNumber(new Date(2026, 11, 15, 0, 0))).toBe(2);
    expect(dailyNumber(new Date(2027, 11, 14, 12, 0))).toBe(366);
  });

  it('gives every day its own seed, the same on every device', () => {
    expect(dailySeed('queens', 1)).toBe(dailySeed('queens', 1));
    expect(dailySeed('queens', 1)).not.toBe(dailySeed('queens', 2));
    expect(dailySeed('queens', 1)).not.toBe(dailySeed('sudoku', 1));
  });

  it('takes every game in turn, but Minesweeper', () => {
    expect(dailyGame(1)).toBe('queens');
    expect(dailyGame(2)).not.toBe('queens');
    const ids = GAMES.filter((g) => !g.initialPuzzle).map((g) => g.id);
    expect([...DAILY_GAMES].sort()).toEqual(ids.sort());
    const turn = new Set(Array.from({ length: DAILY_GAMES.size }, (_, i) => dailyGame(i + 1)));
    expect(turn.size).toBe(DAILY_GAMES.size);
    expect(dailyGame(DAILY_GAMES.size + 1)).toBe('queens');
  });

  it('makes the same puzzle from the same day, in every game', () => {
    for (const game of GAMES.filter((g) => DAILY_GAMES.has(g.id))) {
      const seed = dailySeed(game.id, 1);
      const generate = GENERATORS[game.id];
      expect(generate(game.defaultVariant, seed), game.id).toEqual(generate(game.defaultVariant, seed));
    }
  }, 60_000);

  it('shares the number, the time and the hints, without the solution', () => {
    const url = 'https://example.com/games/queens/';
    expect(shareText('Queens', 42, 97_400, 0, url)).toBe(`🧩 Daily challenge #42 · Queens\n⏱️ 1:37 · no hints\nCan you beat me? ${url}`);
    expect(shareText('Queens', 42, 45_000, 2, url)).toContain('⏱️ 45.0s · 2 checks');
  });
});
