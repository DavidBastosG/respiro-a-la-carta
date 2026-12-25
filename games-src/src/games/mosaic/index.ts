import { cellName, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { EMPTY, MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { block, DEFAULT_VARIANT, SIZES, VARIANTS, type MosaicPuzzle } from './logic';
import './style.css';

const SHADED = MARKED;
const DOT = RULED_OUT;
const NAMES = ['empty', 'shaded', 'unshaded'];

export const mosaic: GameModule<MosaicPuzzle, MarkState> = {
  id: 'mosaic',
  title: 'Mosaic',
  blurb: 'Shade cells so each number counts the shaded cells around it.',
  aka: ['Fill-a-Pix'],
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><rect x="2" y="2" width="9" height="9"/><rect x="20" y="2" width="8" height="9"/><rect x="11" y="11" width="9" height="9"/><rect x="2" y="20" width="9" height="8"/><rect x="20" y="20" width="8" height="8"/></g><g style="fill:var(--surface)" font-family="system-ui,sans-serif" font-weight="700" font-size="8" text-anchor="middle"><text x="15.500" y="18">5</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  ...markRules<MosaicPuzzle>(),
  looksDone: (_, s) => !s.cells.includes(EMPTY),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, clues } = ctx.puzzle;
    const blocks = clues.map((_, i) => block(n, i));
    const cells = gridCells(board, n, t('Mosaic board'));
    cells.forEach((cell, i) => clues[i] >= 0 && cell.append(el('span', 'num', String(clues[i]))));
    ctx.fit(n, n);

    const render = () => {
      const s = ctx.state.cells;
      cells.forEach((cell, i) => {
        const v = s[i];
        cell.classList.toggle('shaded', v === SHADED);
        cell.classList.toggle('dot', v === DOT);
        cell.classList.remove('wrong');
        if (clues[i] >= 0) {
          const cells3 = blocks[i];
          const shaded = cells3.filter((j) => s[j] === SHADED).length;
          const open = cells3.filter((j) => s[j] === EMPTY).length;
          cell.classList.toggle('bad', shaded > clues[i] || shaded + open < clues[i]);
          cell.classList.toggle('done', shaded === clues[i] && (open === 0 || ctx.finished));
        }
        const what = `${t(NAMES[v])}${clues[i] >= 0 ? `, ${t('number {n}', { n: clues[i] })}` : ''}`;
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${what}`);
      });
    };

    return mountMarks(ctx, { cells, hint: t('Tap: shade → dot → clear. Drag to paint.'), render });
  },
};
