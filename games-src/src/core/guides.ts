import type { Bi, Guide, RawGuide } from './guideKit';
import type { Lang } from './i18n';

export type { Drawing, Example, Guide, LineStyle } from './guideKit';

/** Each game's rules sheet lives beside it, in `src/games/<game>/guide.ts`. */
const FILES = import.meta.glob<RawGuide>('../games/*/guide.ts', { eager: true, import: 'guide' });
const RAW: Record<string, RawGuide> = Object.fromEntries(Object.entries(FILES).map(([path, guide]) => [path.split('/').at(-2)!, guide]));

/** Ends the controls of every game that has the Undo and Check buttons. */
const COMMON: Bi<string> = {
  en: 'Undo takes back your last move. Check marks your mistakes in red.',
  es: 'Deshacer revierte tu última jugada. Comprobar marca tus errores en rojo.',
};

export const GUIDE_IDS = Object.keys(RAW);

export function guideFor(id: string, lang: Lang): Guide | null {
  const g = RAW[id];
  if (!g) return null;
  const common = g.common === undefined ? COMMON : g.common;
  return {
    aim: g.aim[lang],
    goal: g.goal[lang],
    rules: g.rules[lang],
    controls: common ? [...g.controls[lang], common[lang]] : g.controls[lang],
    examples: g.examples.map((e) => e[lang]),
    tips: g.tips[lang],
  };
}
