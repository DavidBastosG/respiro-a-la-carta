import type { Variant, VariantAxis } from './types';

/** The suffix a difficulty adds to a size's id. */
export type Difficulty = 'e' | '' | 'h';

/**
 * Medium has no suffix: it is what a size meant before there were difficulties, so saves and best times made
 * then still fit.
 */
export const DIFFICULTIES: (Variant & { id: Difficulty })[] = [
  { id: 'e', label: 'Easy' },
  { id: '', label: 'Medium' },
  { id: 'h', label: 'Hard' },
];

/** Every size at every difficulty; the id is the size's id followed by the difficulty's suffix, as in `9h`. */
export function withDifficulties<V extends Variant>(sizes: readonly V[]): V[] {
  return sizes.flatMap((size) => DIFFICULTIES.map((d) => ({ ...size, id: size.id + d.id, label: `${size.label} ${d.label}` })));
}

/** The rows of choices for a game whose variants come from `withDifficulties`. */
export function sizeAxes(sizes: readonly Variant[]): VariantAxis[] {
  return [
    { label: 'Size', options: [...sizes] },
    { label: 'Difficulty', options: DIFFICULTIES },
  ];
}

/** Splits a variant id from `withDifficulties` into its size id and difficulty (`fallback` if it matches no size). */
export function splitVariant(variant: string, sizes: readonly Variant[], fallback: string): { size: string; difficulty: Difficulty } {
  for (const id of [variant, fallback]) {
    for (const { id: difficulty } of DIFFICULTIES) {
      const size = difficulty ? id.slice(0, -difficulty.length) : id;
      if (id.endsWith(difficulty) && sizes.some((s) => s.id === size)) return { size, difficulty };
    }
  }
  throw new Error(`unknown variant ${fallback}`);
}
