import { cellName, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { EMPTY, MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import type { GameModule } from '../../core/types';
import { DEFAULT_VARIANT, sight, SIZES, VARIANTS, WHITE, type LightUpPuzzle } from './logic';
import './style.css';

const BULB = MARKED;
const DOT = RULED_OUT;
const NAMES = ['empty', 'bulb', 'no bulb'];

export const lightup: GameModule<LightUpPuzzle, MarkState> = {
  id: 'lightup',
  title: 'Light Up',
  blurb: 'Place bulbs to light every cell; bulbs must not light each other.',
  aka: ['Akari'],
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="2" width="9" height="9" fill="currentColor"/><rect x="19" y="19" width="9" height="9" fill="currentColor"/><path d="M15 6v18M6 15h18" stroke="currentColor" stroke-width="5" opacity=".28"/><circle cx="15" cy="15" r="5" fill="currentColor"/></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  ...markRules<LightUpPuzzle>(),
  // Every square lit.
  looksDone: (p, s) => {
    const lit = new Set(s.cells.flatMap((v, i) => (v === BULB ? sight(p.size, p.clues, i) : [])));
    return p.clues.every((c, i) => c !== WHITE || lit.has(i));
  },

  mount(ctx) {
    const { board } = ctx;
    const { size: n, clues } = ctx.puzzle;
    const views = clues.map((c, i) => (c === WHITE ? sight(n, clues, i) : []));
    const cells = gridCells(board, n, t('Light Up board'));
    cells.forEach((cell, i) => {
      if (clues[i] !== WHITE) cell.classList.add('wall');
      if (clues[i] >= 0) cell.textContent = String(clues[i]);
    });
    ctx.fit(n, n);

    const render = () => {
      const s = ctx.state.cells;
      const lit = new Array<number>(n * n).fill(0);
      s.forEach((v, i) => {
        if (v === BULB) for (const j of views[i]) lit[j]++;
      });
      cells.forEach((cell, i) => {
        const v = s[i];
        cell.classList.remove('wrong');
        if (clues[i] !== WHITE) {
          const around = [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < n * n && clues[j] === WHITE);
          const bulbs = around.filter((j) => s[j] === BULB).length;
          const open = around.filter((j) => s[j] === EMPTY && !lit[j]).length;
          const want = clues[i];
          cell.classList.toggle('bad', want >= 0 && (bulbs > want || bulbs + open < want));
          cell.classList.toggle('done', want >= 0 && bulbs === want);
          cell.setAttribute('aria-label', `${cellName(n, i)}: ${want >= 0 ? t('wall {n}', { n: want }) : t('wall')}`);
          return;
        }
        cell.classList.toggle('is-bulb', v === BULB);
        cell.classList.toggle('is-dot', v === DOT);
        cell.classList.toggle('lit', lit[i] > 0);
        cell.classList.toggle('clash', v === BULB && lit[i] > 1);
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${t(NAMES[v])}${lit[i] ? `, ${t('lit')}` : ''}`);
      });
    };

    return mountMarks(ctx, { cells, hint: t('Tap: bulb → dot → clear. Drag to add dots.'), render, dragValue: DOT, locked: (i) => clues[i] !== WHITE });
  },
};
