import { describe, expect, it } from 'vitest';
import { CHANGES } from './changelog';

describe('changelog', () => {
  it('has real dates, newest first', () => {
    const dates = CHANGES.map((c) => c.date);
    for (const date of dates) expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('has every change in English and Spanish', () => {
    for (const c of CHANGES) {
      expect(c.en.trim()).not.toBe('');
      expect(c.es.trim()).not.toBe('');
    }
  });
});
