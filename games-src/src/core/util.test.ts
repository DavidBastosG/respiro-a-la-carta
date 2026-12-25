import { describe, expect, it } from 'vitest';
import { axisPicks, firstVariant, formatResult, formatTime } from './util';

describe('formatResult', () => {
  it('shows tenths of a second under a minute', () => {
    expect(formatResult(6345)).toBe('6.3s');
    expect(formatResult(0)).toBe('0.0s');
    expect(formatResult(850)).toBe('0.8s');
  });

  it('rounds down, so it never reaches 60.0s', () => {
    expect(formatResult(59_999)).toBe('59.9s');
  });

  it('matches formatTime from a minute up', () => {
    expect(formatResult(60_000)).toBe('1:00');
    expect(formatResult(83_400)).toBe(formatTime(83_400));
    expect(formatResult(3_725_000)).toBe('1:02:05');
  });
});

describe('axisPicks', () => {
  const opts = (...ids: string[]) => ids.map((id) => ({ id, label: id }));
  const axes = [
    { label: 'Size', options: opts('7', '8', '10') },
    { label: 'Difficulty', options: opts('e', '', 'h') },
  ];

  it('splits a variant id into one option per axis', () => {
    expect(axisPicks(axes, '8h')).toEqual(['8', 'h']);
    expect(axisPicks(axes, '10e')).toEqual(['10', 'e']);
    expect(axisPicks(axes, '7')).toEqual(['7', '']);
  });

  it('falls back to the first options for an unknown id', () => {
    expect(axisPicks(axes, '9x')).toEqual(['7', 'e']);
  });
});

describe('firstVariant', () => {
  const variants = ['5', '5e', '5h', '7', '7e', '7h'].map((id) => ({ id, label: id }));

  it('is the easy level of the usual size', () => {
    expect(firstVariant({ variants, defaultVariant: '7' })).toBe('7e');
  });

  it('is the one the game names, if it does', () => {
    expect(firstVariant({ variants, defaultVariant: '7', firstVariant: '5e' })).toBe('5e');
  });

  it('is the usual one when that is easy already', () => {
    expect(firstVariant({ variants, defaultVariant: '7e' })).toBe('7e');
  });
});
