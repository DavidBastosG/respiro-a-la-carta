import { describe, expect, it } from 'vitest';
import { sizeAxes, splitVariant, withDifficulties } from './difficulty';
import { axisPicks } from './util';

const SIZES = [
  { id: '9x9', label: '9×9', mines: 10 },
  { id: '9x16', label: '9×16', mines: 22 },
];

describe('difficulty variants', () => {
  it('lists every size at every difficulty, medium keeping the bare id', () => {
    const variants = withDifficulties(SIZES);
    expect(variants.map((v) => v.id)).toEqual(['9x9e', '9x9', '9x9h', '9x16e', '9x16', '9x16h']);
    expect(variants[0]).toEqual({ id: '9x9e', label: '9×9 Easy', mines: 10 });
  });

  it('splits an id back into size and difficulty', () => {
    expect(splitVariant('9x16h', SIZES, '9x9')).toEqual({ size: '9x16', difficulty: 'h' });
    expect(splitVariant('9x9', SIZES, '9x9')).toEqual({ size: '9x9', difficulty: '' });
    expect(splitVariant('nope', SIZES, '9x16e')).toEqual({ size: '9x16', difficulty: 'e' });
  });

  it('agrees with the rows of chips', () => {
    for (const { id } of withDifficulties(SIZES)) {
      const { size, difficulty } = splitVariant(id, SIZES, '9x9');
      expect(axisPicks(sizeAxes(SIZES), id)).toEqual([size, difficulty]);
    }
  });
});
