import { cyclePaint } from './pointer';
import type { BasePuzzle, GameContext, GameModule, GameView } from './types';
import { el } from './util';

/**
 * What the games share where every cell is empty, marked (shaded, sea, a bulb, a tent) or ruled out, and a tap
 * goes round the three: Hitori, Nurikabe, Kuromasu, Norinori, Mosaic, Light Up and Tents. The puzzle's `solution`
 * says which cells are marked; each game keeps its own board and its own way of showing what clashes.
 */
export const EMPTY = 0;
export const MARKED = 1;
export const RULED_OUT = 2;

export interface MarkState {
  /** Per cell: EMPTY, MARKED or RULED_OUT. Cells that take no input (clues, walls, trees) stay EMPTY. */
  cells: number[];
}

type MarkPuzzle = BasePuzzle & { solution: boolean[] };
type Rules<P extends MarkPuzzle> = Pick<GameModule<P, MarkState>, 'newState' | 'isSolved' | 'mistakes' | 'hasProgress' | 'isValidSave'>;

/** The parts of the game's entry that follow from the solution alone. */
export function markRules<P extends MarkPuzzle>(): Rules<P> {
  return {
    newState: (p) => ({ cells: new Array(p.solution.length).fill(EMPTY) }),
    isSolved: (p, s) => s.cells.every((v, i) => (v === MARKED) === p.solution[i]),
    // A mark where there is none, or a cell ruled out that should be marked.
    mistakes: (p, s) => s.cells.flatMap((v, i) => ((v === MARKED && !p.solution[i]) || (v === RULED_OUT && p.solution[i]) ? [i] : [])),
    hasProgress: (_, s) => s.cells.some((v) => v !== EMPTY),
    isValidSave: (p, s) => Array.isArray(s?.cells) && s.cells.length === p.solution.length,
  };
}

/**
 * Tap-to-cycle and drag-to-paint input over the board's cells, with the hint under the board. `render` redraws
 * the board from the state; `locked` cells take no input; `dragValue` is what a drag paints and
 * `lockedDragValue` what it does from a locked cell (see `cyclePaint`).
 */
export function mountMarks(
  ctx: GameContext<unknown, MarkState>,
  opts: { cells: HTMLElement[]; hint: string; render(): void; locked?(i: number): boolean; dragValue?: number; lockedDragValue?: number },
): GameView {
  ctx.toolbar.append(el('p', 'hint', opts.hint));
  const stop = cyclePaint({
    board: ctx.board,
    canEdit: () => !ctx.finished,
    locked: opts.locked ?? (() => false),
    cells: () => ctx.state.cells,
    empty: EMPTY,
    next: (v) => (v + 1) % 3,
    dragValue: opts.dragValue,
    lockedDragValue: opts.lockedDragValue,
    checkpoint: ctx.checkpoint,
    changed: opts.render,
    commit: ctx.commit,
  });
  return {
    render: opts.render,
    showMistakes: (wrong) => wrong.forEach((i) => opts.cells[i].classList.add('wrong')),
    destroy: stop,
  };
}
