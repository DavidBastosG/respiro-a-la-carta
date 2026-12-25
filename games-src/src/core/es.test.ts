import { describe, expect, it } from 'vitest';
import { ES } from './es';

const files = import.meta.glob<Record<string, string>>('../games/*/es.ts', { eager: true, import: 'es' });
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('Spanish text', () => {
  it('fills the same placeholders as the English', () => {
    for (const [en, es] of Object.entries(ES)) expect(placeholders(es), en).toEqual(placeholders(en));
  });

  it('keeps each string in one place', () => {
    // A string two games use belongs in core/es.ts; in two game files, the two could drift apart.
    const seen = new Map<string, string>();
    for (const [file, strings] of Object.entries(files)) {
      for (const en of Object.keys(strings)) {
        expect(seen.get(en), `"${en}" is in ${file} and ${seen.get(en)}`).toBeUndefined();
        seen.set(en, file);
      }
    }
    expect(Object.keys(ES).length).toBeGreaterThan(seen.size);
  });
});
