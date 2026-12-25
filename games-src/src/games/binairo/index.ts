import { gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { cyclePaint } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { clashes, DEFAULT_VARIANT, EMPTY, SIZES, VARIANTS, type BinairoPuzzle } from './logic';
import { t } from '../../core/i18n';
import './style.css';

export interface BinairoState {
  /** Player entries: EMPTY, 0 or 1 (givens are read from the puzzle). */
  cells: number[];
}

const NEXT: Record<number, number> = { [EMPTY]: 0, 0: 1, 1: EMPTY };

export const binairo: GameModule<BinairoPuzzle, BinairoState> = {
  id: 'binairo',
  title: 'Binairo',
  blurb: 'Fill the grid with 0s and 1s, balanced and never three in a row.',
  aka: ['Takuzu'],
  icon: `<svg viewBox="0 0 30 30"><g font-family="system-ui,sans-serif" font-weight="700" font-size="11" text-anchor="middle"><circle cx="8" cy="8" r="6.5" fill="#f59e0b"/><circle cx="22" cy="8" r="6.5" fill="currentColor"/><circle cx="8" cy="22" r="6.5" fill="currentColor"/><circle cx="22" cy="22" r="6.5" fill="#f59e0b"/><text x="8" y="12" fill="#fff">0</text><text x="22" y="12" fill="#fff">1</text><text x="8" y="26" fill="#fff">1</text><text x="22" y="26" fill="#fff">0</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => ({ cells: [...p.givens] }),
  isSolved: (p, s) => s.cells.every((v, i) => v === p.solution[i]),
  looksDone: (_, s) => !s.cells.includes(EMPTY),
  mistakes: (p, s) => s.cells.flatMap((v, i) => (v !== EMPTY && p.givens[i] === EMPTY && v !== p.solution[i] ? [i] : [])),
  hasProgress: (p, s) => s.cells.some((v, i) => p.givens[i] === EMPTY && v !== EMPTY),
  isValidSave: (p, s) => s.cells.length === p.size * p.size,

  mount(ctx) {
    const { board } = ctx;
    const { size, givens } = ctx.puzzle;
    const cells = gridCells(board, size, t('Binairo board'));
    cells.forEach((cell, i) => {
      cell.classList.toggle('given', givens[i] !== EMPTY);
      cell.append(el('span', 'bit'));
    });
    ctx.fit(size, size);

    const hint = el('p', 'hint', t('Tap: empty → 0 → 1. Drag to paint.'));
    ctx.toolbar.append(hint);

    const renderCell = (i: number, clash: Set<number>) => {
      const v = ctx.state.cells[i];
      const cell = cells[i];
      cell.classList.remove('wrong');
      cell.classList.toggle('clash', clash.has(i));
      cell.classList.toggle('v0', v === 0);
      cell.classList.toggle('v1', v === 1);
      cell.firstElementChild!.textContent = v === EMPTY ? '' : String(v);
      const r = Math.floor(i / size) + 1;
      const c = (i % size) + 1;
      cell.setAttribute('aria-label', `${t('Row {r}, column {c}', { r, c })}: ${v === EMPTY ? t('empty') : v}${givens[i] !== EMPTY ? t(', given') : ''}`);
    };
    // A change can make or end a clash anywhere in its row and column, so every cell is redrawn.
    const render = () => {
      const clash = clashes(size, ctx.state.cells);
      cells.forEach((_, i) => renderCell(i, clash));
    };

    const stop = cyclePaint({
      board,
      canEdit: () => !ctx.finished,
      locked: (i) => givens[i] !== EMPTY,
      cells: () => ctx.state.cells,
      empty: EMPTY,
      next: (v) => NEXT[v],
      checkpoint: ctx.checkpoint,
      changed: render,
      commit: ctx.commit,
    });

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((i) => cells[i].classList.add('wrong')),
      destroy: stop,
    };
  },
};
