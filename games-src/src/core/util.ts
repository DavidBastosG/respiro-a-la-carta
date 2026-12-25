import { lang, t } from './i18n';
import type { GameModule, VariantAxis } from './types';

/** Formats a duration as m:ss (or h:mm:ss). */
export function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/**
 * Formats a finished time. Under a minute it shows tenths of a second, as in `6.3s`, since whole
 * seconds are too coarse to tell quick solves apart. It rounds down, like `formatTime`.
 */
export function formatResult(ms: number): string {
  if (ms >= 60_000) return formatTime(ms);
  const seconds = (Math.floor(ms / 100) / 10).toFixed(1);
  return lang() === 'es' ? `${seconds.replace('.', ',')} s` : `${seconds}s`;
}

/**
 * The variant a newcomer to the game starts on: the easy level of its usual size, unless the game names another.
 * It is apart from `defaultVariant` because the daily challenge is made from that one.
 */
export function firstVariant(game: Pick<GameModule, 'variants' | 'defaultVariant' | 'firstVariant'>): string {
  if (game.firstVariant) return game.firstVariant;
  const easy = `${game.defaultVariant}e`;
  return game.variants.some((v) => v.id === easy) ? easy : game.defaultVariant;
}

/** The option chosen on each axis for a variant id (the first options if the id matches no combination). */
export function axisPicks(axes: VariantAxis[], variant: string): string[] {
  const find = (a: number, rest: string): string[] | null => {
    if (a === axes.length) return rest ? null : [];
    for (const { id } of axes[a].options) {
      const tail = rest.startsWith(id) ? find(a + 1, rest.slice(id.length)) : null;
      if (tail) return [id, ...tail];
    }
    return null;
  };
  return find(0, variant) ?? axes.map((axis) => axis.options[0].id);
}

/** A variant's name in the current language: its option on each axis, or its own label. */
export function variantLabel(game: Pick<GameModule, 'variants' | 'variantAxes'>, variant: string): string {
  const { variantAxes: axes } = game;
  if (!axes) return t(game.variants.find((v) => v.id === variant)?.label ?? variant);
  const picks = axisPicks(axes, variant);
  // An axis with a single option (one size) says nothing.
  return axes.flatMap((axis, a) => (axis.options.length > 1 ? [t(axis.options.find((o) => o.id === picks[a])!.label)] : [])).join(' ');
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Shorthand for creating an element with a class and optional text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * `dy` that centres a line of SVG text on its `y`. Digits are about 0.7em tall, so half of that below the baseline.
 * `dominant-baseline: central` would say the same, but iOS Safari ignores it at the sub-pixel font sizes our boards
 * use (they are drawn in cell units), which left the text sitting above the centre.
 */
export const TEXT_DY = '0.35em';
