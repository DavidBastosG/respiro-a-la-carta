import { describe, expect, it } from 'vitest';
import { cutOff } from './board';

const grid = (rows: string[]) => [...rows.join('')].map((ch) => ch === '.');
const show = (cut: boolean[], n: number) =>
  Array.from({ length: n }, (_, r) => cut.slice(r * n, r * n + n).map((c) => (c ? 'x' : '.')).join(''));

describe('cutOff', () => {
  it('finds nothing while the open squares hang together', () => {
    expect(cutOff(3, grid(['.#.', '...', '#..'])).some(Boolean)).toBe(false);
    expect(cutOff(2, grid(['##', '##'])).some(Boolean)).toBe(false);
  });
  it('marks every group but the largest, and does not join them round the edges or by a corner', () => {
    expect(show(cutOff(4, grid(['.#..', '#...', '...#', '..#.'])), 4)).toEqual(['x...', '....', '....', '...x']);
  });
});
