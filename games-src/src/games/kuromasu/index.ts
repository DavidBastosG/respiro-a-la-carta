import { cellName, cutOff, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { EMPTY, MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import type { GameModule } from '../../core/types';
import { DEFAULT_VARIANT, SIZES, VARIANTS, type KuromasuPuzzle } from './logic';
import './style.css';

const SHADED = MARKED;
const DOT = RULED_OUT;
const NAMES = ['empty', 'shaded', 'unshaded'];

/** How many cells a number sees: `loose` counts unmarked cells as visible, otherwise only cells marked unshaded. */
function reach(n: number, cells: number[], clues: number[], i: number, loose: boolean): number {
  let count = 1;
  const [r, c] = [Math.floor(i / n), i % n];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    for (let rr = r + dr, cc = c + dc; rr >= 0 && rr < n && cc >= 0 && cc < n; rr += dr, cc += dc) {
      const j = rr * n + cc;
      const v = cells[j];
      if (v === SHADED || (!loose && v === EMPTY && !clues[j])) break;
      count++;
    }
  }
  return count;
}

export const kuromasu: GameModule<KuromasuPuzzle, MarkState> = {
  id: 'kuromasu',
  title: 'Kuromasu',
  blurb: 'Shade cells so every number sees exactly that many cells.',
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="12" y="2" width="8" height="8" fill="currentColor"/><rect x="2" y="20" width="8" height="8" fill="currentColor"/><g fill="currentColor" font-family="system-ui,sans-serif" font-weight="700" font-size="8" text-anchor="middle"><text x="7" y="16">4</text><text x="24" y="21">3</text><text x="16" y="25">5</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  ...markRules<KuromasuPuzzle>(),
  // Every number sees its count, taking the empty squares as unshaded.
  looksDone: (p, s) => p.clues.every((c, i) => !c || reach(p.size, s.cells, p.clues, i, true) === c),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, clues } = ctx.puzzle;
    const cells = gridCells(board, n, t('Kuromasu board'));
    cells.forEach((cell, i) => {
      if (!clues[i]) return;
      cell.classList.add('clue');
      cell.textContent = String(clues[i]);
    });
    ctx.fit(n, n);

    // What each number sees on an empty board. One that needs it all isn't met until its view is settled.
    const widest = clues.map((c, i) => (c ? reach(n, clues.map(() => 0), clues, i, true) : 0));

    const render = () => {
      const s = ctx.state.cells;
      const cut = cutOff(n, s.map((v) => v !== SHADED));
      const solved = kuromasu.isSolved(ctx.puzzle, ctx.state);
      cells.forEach((cell, i) => {
        const v = s[i];
        const r = Math.floor(i / n);
        const c = i % n;
        const touching = v === SHADED && ((c < n - 1 && s[i + 1] === SHADED) || (c > 0 && s[i - 1] === SHADED) || (r < n - 1 && s[i + n] === SHADED) || (r > 0 && s[i - n] === SHADED));
        cell.classList.toggle('shaded', v === SHADED);
        cell.classList.toggle('dot', v === DOT);
        cell.classList.toggle('clash', touching);
        cell.classList.toggle('cut', cut[i]);
        cell.classList.remove('wrong');
        if (clues[i]) {
          const hi = reach(n, s, clues, i, true);
          const lo = reach(n, s, clues, i, false);
          cell.classList.toggle('bad', hi < clues[i] || lo > clues[i]);
          cell.classList.toggle('done', hi === clues[i] && (solved || lo === hi || hi < widest[i]));
        }
        const what = clues[i] ? t('number {n}', { n: clues[i] }) : t(NAMES[v]);
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${what}`);
      });
    };

    return mountMarks(ctx, { cells, hint: t('Tap: shade → dot → clear. Drag to add dots.'), render, dragValue: DOT, locked: (i) => clues[i] > 0 });
  },
};
