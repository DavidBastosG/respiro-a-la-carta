import { gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { trackStrokes } from '../../core/pointer';
import { regionWalls } from '../../core/regions';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { DEFAULT_VARIANT, SIZES, VARIANTS, ruledOut, type QueensPuzzle } from './logic';
import { t } from '../../core/i18n';
import './style.css';

const EMPTY = 0;
const MARK = 1;
const QUEEN = 2;

export interface QueensState {
  /** Per cell: EMPTY, MARK (✕) or QUEEN. Automatic ✕s are derived when drawing. */
  cells: number[];
}

const CROWN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 8l4.5 4L12 4l4.5 8L21 8l-2 11H5z"/><rect fill="currentColor" x="5" y="20" width="14" height="2" rx="1"/></svg>`;

/** Queens that share a row, column or region with another queen, or touch one. */
function clashes(p: QueensPuzzle, cells: number[]): Set<number> {
  const n = p.size;
  const queens = cells.flatMap((v, i) => (v === QUEEN ? [i] : []));
  const out = new Set<number>();
  for (let a = 0; a < queens.length; a++) {
    for (let b = a + 1; b < queens.length; b++) {
      const [i, j] = [queens[a], queens[b]];
      const [ri, ci, rj, cj] = [Math.floor(i / n), i % n, Math.floor(j / n), j % n];
      if (ri === rj || ci === cj || p.regions[i] === p.regions[j] || (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1)) {
        out.add(i).add(j);
      }
    }
  }
  return out;
}

/** Whether there are queens to place and nowhere to put them, going by the queens and the ✕s on the board. */
function noRoom(p: QueensPuzzle, cells: number[]): boolean {
  const queens = cells.flatMap((v, i) => (v === QUEEN ? [i] : []));
  const missing = p.size - queens.length;
  if (missing <= 0) return false;
  const out = new Set(queens.flatMap((q) => [q, ...ruledOut(p.size, p.regions, q)]));
  // With one to go, a ✕ of the player's own where it would fit may be the first of the two taps that place it.
  return cells.every((v, i) => out.has(i) || (v === MARK && missing > 1));
}

export const queens: GameModule<QueensPuzzle, QueensState> = {
  id: 'queens',
  title: 'Queens',
  blurb: 'One queen in every row, column and colored region — and no two may touch.',
  aka: ['Star Battle'],
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="13" height="13" rx="2" fill="#f4a6a6"/><rect x="15" y="2" width="13" height="13" rx="2" fill="#9fd8e6"/><rect x="2" y="15" width="13" height="13" rx="2" fill="#b8e0a8"/><rect x="15" y="15" width="13" height="13" rx="2" fill="#f9d38c"/><path fill="#1e293b" d="M17 7l2.5 2.2L21.5 4.5l2 4.7L26 7l-1.2 6.5h-6.6z"/><path stroke="#1e293b" stroke-width="1.8" stroke-linecap="round" d="M5.5 18.5l6 6m0-6l-6 6"/></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  firstVariant: '7e',
  variantAxes: sizeAxes(SIZES),
  settings: [
    { id: 'autoMark', label: 'Auto-✕ cells ruled out by queens', default: true },
    { id: 'patterns', label: 'Region patterns (color-blind help)', default: false },
  ],
  newState: (p) => ({ cells: new Array(p.size * p.size).fill(EMPTY) }),
  isSolved: (p, s) => p.solution.every((c, r) => s.cells[r * p.size + c] === QUEEN) && s.cells.filter((v) => v === QUEEN).length === p.size,
  looksDone: (p, s) =>
    s.cells.filter((v) => v === QUEEN).length === p.size || (noRoom(p, s.cells) && t('There’s no room left for every queen. Try Check.')),
  mistakes: (p, s) =>
    s.cells.flatMap((v, i) => {
      const isQueen = p.solution[Math.floor(i / p.size)] === i % p.size;
      return (v === QUEEN && !isQueen) || (v === MARK && isQueen) ? [i] : [];
    }),
  hasProgress: (_, s) => s.cells.some((v) => v !== EMPTY),
  isValidSave: (p, s) => s.cells.length === p.size * p.size,

  mount(ctx) {
    const { board } = ctx;
    const p = ctx.puzzle;
    const n = p.size;
    const cells = gridCells(board, n, t('Queens board'));
    cells.forEach((cell, i) => cell.classList.add(`rg-${p.regions[i]}`));
    board.append(regionWalls(n, p.regions));
    ctx.fit(n, n);
    ctx.toolbar.append(el('p', 'hint', t('Tap: ✕ → queen → empty. Drag to mark ✕.')));

    /** Cells shown with ✕: manual marks plus, if enabled, cells ruled out by queens. */
    const shownMarks = () => {
      const shown = new Set<number>();
      ctx.state.cells.forEach((v, i) => {
        if (v === MARK) shown.add(i);
        if (v === QUEEN && ctx.setting('autoMark')) for (const j of ruledOut(n, p.regions, i)) shown.add(j);
      });
      return shown;
    };

    const render = () => {
      const marks = shownMarks();
      const clash = clashes(p, ctx.state.cells);
      board.classList.toggle('patterns', ctx.setting('patterns'));
      cells.forEach((cell, i) => {
        const v = ctx.state.cells[i];
        const shown = v === QUEEN ? 'queen' : marks.has(i) ? 'mark' : '';
        if (cell.dataset.v !== shown) {
          cell.dataset.v = shown;
          cell.innerHTML = shown === 'queen' ? CROWN : '';
        }
        cell.classList.toggle('auto', shown === 'mark' && v !== MARK);
        cell.classList.toggle('clash', clash.has(i));
        cell.classList.remove('wrong');
        const r = Math.floor(i / n) + 1;
        const c = (i % n) + 1;
        cell.setAttribute('aria-label', t('Row {r}, column {c}, region {g}: {v}', { r, c, g: p.regions[i] + 1, v: t(shown || 'empty') }));
      });
    };

    // A tap cycles the cell; a drag paints ✕ (or erases ✕ when it starts on one of the player's own) and never touches queens.
    // A drag stays in the row or column of the cell it starts on, so a wandering finger can't mark the line next to it.
    let stroke: { start: number; erase: boolean; dirty: boolean; axis: 'row' | 'col' | null } | null = null;
    const set = (i: number, v: number) => {
      if (ctx.state.cells[i] === v) return;
      if (!stroke!.dirty) ctx.checkpoint();
      stroke!.dirty = true;
      ctx.state.cells[i] = v;
    };
    const paint = (i: number) => {
      const v = ctx.state.cells[i];
      if (v === QUEEN) return;
      set(i, stroke!.erase ? EMPTY : MARK);
    };
    const stop = trackStrokes(board, {
      start(i) {
        if (ctx.finished) return false;
        const shown = ctx.state.cells[i] !== QUEEN && shownMarks().has(i);
        stroke = { start: i, erase: ctx.state.cells[i] === MARK, dirty: false, axis: null };
        if (ctx.state.cells[i] === EMPTY && !shown) paint(i);
        render();
        return true;
      },
      enter(i) {
        if (!stroke) return;
        const dr = Math.floor(i / n) - Math.floor(stroke.start / n);
        const dc = (i % n) - (stroke.start % n);
        // The first move that is clearly sideways or clearly up/down picks the line; an exact diagonal waits.
        if (!stroke.axis && Math.abs(dr) !== Math.abs(dc)) stroke.axis = Math.abs(dc) > Math.abs(dr) ? 'row' : 'col';
        if (!stroke.axis) return;
        // Paint from the start to the finger's position along that line, ignoring how far it strayed off it.
        const [d, step] = stroke.axis === 'row' ? [dc, 1] : [dr, n];
        for (let k = 0; k <= Math.abs(d); k++) paint(stroke.start + Math.sign(d) * k * step);
        render();
      },
      end(moved) {
        if (!stroke) return;
        if (!moved) {
          const i = stroke.start;
          const v = ctx.state.cells[i];
          const shown = shownMarks().has(i);
          if (!stroke.dirty) {
            if (v === QUEEN) set(i, EMPTY);
            else if (shown) set(i, QUEEN);
          }
        }
        const dirty = stroke.dirty;
        stroke = null;
        if (dirty) ctx.commit();
      },
    });

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((i) => cells[i].classList.add('wrong')),
      destroy: stop,
    };
  },
};
