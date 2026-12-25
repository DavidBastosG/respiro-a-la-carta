import { beforeEach, describe, expect, it, vi } from 'vitest';

const mem = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
});

import { getProgressReport, ladderFor, recordLoss, recordWin, setAutoMode } from './progression';
import { sizeAxes, withDifficulties } from './difficulty';

const SIZES = [
  { id: '4', label: '4×4' },
  { id: '6', label: '6×6' },
  { id: '9', label: '9×9' },
];
const mockSudoku = {
  id: 'sudoku',
  defaultVariant: '9e',
  variants: withDifficulties(SIZES),
  variantAxes: sizeAxes(SIZES),
};

describe('adaptive progression', () => {
  beforeEach(() => mem.clear());

  it('builds a smooth size × difficulty ladder from easiest to hardest', () => {
    expect(ladderFor(mockSudoku)).toEqual(['4e', '4', '6e', '4h', '6', '9e', '6h', '9', '9h']);
  });

  it('does not rush to Hard: requires 4 clean wins at level 0 and respects 24h cooldown', () => {
    const day1 = Date.UTC(2026, 11, 25, 10, 0);
    // First 3 clean wins keep you at level 0.
    for (let i = 0; i < 3; i++) {
      const r = recordWin(mockSudoku, { variant: '4e', elapsed: 30_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day1 + i * 1000);
      expect(r.leveledUp).toBe(false);
      expect(r.report.level).toBe(0);
    }
    // 4th clean win moves gently from 4e -> 4 (still 4×4!).
    const r4 = recordWin(mockSudoku, { variant: '4e', elapsed: 30_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day1 + 5000);
    expect(r4.leveledUp).toBe(true);
    expect(r4.report.level).toBe(1);
    expect(r4.report.currentVariant).toBe('4');

    // Even winning 6 more clean games the same day won't jump again (cooldown active!).
    for (let i = 0; i < 6; i++) {
      const r = recordWin(mockSudoku, { variant: '4', elapsed: 30_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day1 + 60_000 * (i + 1));
      expect(r.leveledUp).toBe(false);
      expect(r.report.level).toBe(1);
      if (i >= 3) expect(r.report.readyWhenCooldownEnds).toBe(true);
    }

    // Next day (25h later), 1 win unlocks level 2 (6×6 Fácil).
    const day2 = day1 + 25 * 60 * 60 * 1000;
    const rNext = recordWin(mockSudoku, { variant: '4', elapsed: 30_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day2);
    expect(rNext.leveledUp).toBe(true);
    expect(rNext.report.level).toBe(2);
    expect(rNext.report.currentVariant).toBe('6e');
  });

  it('weights assisted wins lower than clean wins', () => {
    const t0 = Date.UTC(2026, 11, 25, 10, 0);
    const assisted = recordWin(mockSudoku, { variant: '4e', elapsed: 60_000, checks: 2, restarts: 1, steppedBack: false, daily: false }, t0);
    expect(assisted.xpDelta).toBe(0.35);
    expect(assisted.report.xp).toBe(0.35);
  });

  it('gently steps down after two consecutive struggles and never drops below 0', () => {
    const day1 = Date.UTC(2026, 11, 25, 10, 0);
    for (let i = 0; i < 4; i++) {
      recordWin(mockSudoku, { variant: '4e', elapsed: 30_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day1 + i * 1000);
    }
    expect(getProgressReport(mockSudoku).level).toBe(1);

    const l1 = recordLoss(mockSudoku, { variant: '4', elapsed: 30_000, checks: 0, restarts: 0, daily: false }, day1 + 20_000);
    expect(l1.leveledDown).toBe(false);
    const l2 = recordLoss(mockSudoku, { variant: '4', elapsed: 30_000, checks: 0, restarts: 0, daily: false }, day1 + 30_000);
    expect(l2.leveledDown).toBe(true);
    expect(l2.report.level).toBe(0);

    // Extra losses never go negative.
    recordLoss(mockSudoku, { variant: '4e', elapsed: 30_000, checks: 0, restarts: 0, daily: false }, day1 + 40_000);
    recordLoss(mockSudoku, { variant: '4e', elapsed: 30_000, checks: 0, restarts: 0, daily: false }, day1 + 50_000);
    expect(getProgressReport(mockSudoku).level).toBe(0);
  });

  it('respects autoMode=false', () => {
    setAutoMode(mockSudoku, false);
    const day1 = Date.UTC(2026, 11, 25, 10, 0);
    for (let i = 0; i < 6; i++) {
      recordWin(mockSudoku, { variant: '4e', elapsed: 30_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day1 + i * 1000);
    }
    expect(getProgressReport(mockSudoku).level).toBe(0);
    expect(getProgressReport(mockSudoku).autoMode).toBe(false);
  });

  it('scopes adaptive difficulty strictly inside the chosen Sudoku size', () => {
    const opts6 = { sizeId: '6' };
    expect(ladderFor(mockSudoku, opts6)).toEqual(['6e', '6', '6h']);
    const day1 = Date.UTC(2026, 11, 25, 10, 0);
    for (let i = 0; i < 4; i++) {
      recordWin(mockSudoku, { variant: '6e', elapsed: 40_000, checks: 0, restarts: 0, steppedBack: false, daily: false }, day1 + i * 1000, opts6);
    }
    // Moves 6e -> 6 (still 6×6!), and 9×9 progress stays independent at 9e.
    expect(getProgressReport(mockSudoku, day1 + 5000, opts6).currentVariant).toBe('6');
    expect(getProgressReport(mockSudoku, day1 + 5000, { sizeId: '9' }).currentVariant).toBe('9e');
    expect(getProgressReport(mockSudoku, day1 + 5000, { sizeId: '4' }).currentVariant).toBe('4e');
  });
});
