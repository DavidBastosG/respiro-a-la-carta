import { cellName, cutOff, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { DEFAULT_VARIANT, SIZES, VARIANTS, type HitoriPuzzle } from './logic';
import { t } from '../../core/i18n';
import './style.css';

const SHADED = MARKED;
const CIRCLED = RULED_OUT;
const NAMES = ['plain', 'shaded', 'circled'];

/** Shaded cells that touch another shaded cell orthogonally. */
function touching(n: number, cells: number[]): Set<number> {
  const out = new Set<number>();
  cells.forEach((v, i) => {
    if (v !== SHADED) return;
    if (i % n < n - 1 && cells[i + 1] === SHADED) out.add(i).add(i + 1);
    if (i + n < cells.length && cells[i + n] === SHADED) out.add(i).add(i + n);
  });
  return out;
}

/** Circled cells whose number is circled again in their row or column. */
function twice(n: number, numbers: number[], cells: number[]): Set<number> {
  const out = new Set<number>();
  cells.forEach((v, i) => {
    if (v !== CIRCLED) return;
    cells.forEach((w, j) => {
      if (w === CIRCLED && j !== i && numbers[j] === numbers[i] && (i % n === j % n || Math.floor(i / n) === Math.floor(j / n))) out.add(i);
    });
  });
  return out;
}

export const hitori: GameModule<HitoriPuzzle, MarkState> = {
  id: 'hitori',
  title: 'Hitori',
  blurb: 'Shade out repeated numbers while keeping the rest connected.',
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="15" y="2" width="13" height="13" fill="currentColor"/><circle cx="8.5" cy="21.5" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/><g font-family="system-ui,sans-serif" font-weight="700" font-size="8" text-anchor="middle" fill="currentColor"><text x="8.5" y="11.5">3</text><text x="8.5" y="24.3">3</text><text x="21.5" y="24.5">1</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  ...markRules<HitoriPuzzle>(),
  // No number left to shade: none repeats among the unshaded.
  looksDone: (p, s) => {
    const n = p.size;
    const seen = new Set<string>();
    return p.numbers.every((v, i) => {
      if (s.cells[i] === SHADED) return true;
      const keys = [`r${Math.floor(i / n)}:${v}`, `c${i % n}:${v}`];
      const fresh = keys.every((k) => !seen.has(k));
      keys.forEach((k) => seen.add(k));
      return fresh;
    });
  },

  mount(ctx) {
    const { board } = ctx;
    const { size: n, numbers } = ctx.puzzle;
    const cells = gridCells(board, n, t('Hitori board'));
    cells.forEach((cell, i) => cell.append(el('span', 'num', String(numbers[i]))));
    ctx.fit(n, n);

    const render = () => {
      const clash = touching(n, ctx.state.cells);
      const repeated = twice(n, numbers, ctx.state.cells);
      const cut = cutOff(n, ctx.state.cells.map((v) => v !== SHADED));
      cells.forEach((cell, i) => {
        const v = ctx.state.cells[i];
        cell.classList.toggle('shaded', v === SHADED);
        cell.classList.toggle('circled', v === CIRCLED);
        cell.classList.toggle('clash', clash.has(i));
        cell.classList.toggle('twice', repeated.has(i));
        cell.classList.toggle('cut', cut[i]);
        cell.classList.remove('wrong');
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${numbers[i]}, ${t(NAMES[v])}`);
      });
    };

    return mountMarks(ctx, { cells, hint: t('Tap: shade → circle → clear. Drag to circle.'), render, dragValue: CIRCLED });
  },
};
