import { cellName } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { cellAt, trackStrokes } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { DEFAULT_VARIANT, SIZES, VARIANTS, type DominosaPuzzle } from './logic';
import './style.css';

const PLACED = 1;
/** The player's note that no domino goes there. */
const SPLIT = 2;
/** A tap this close (in cells) to the line between two squares is on the line. */
const LINE_HIT = 0.13;

export interface DominosaState {
  /** Per possible domino (see `puzzle.edges`): 0, PLACED or SPLIT. */
  edges: number[];
}

export const dominosa: GameModule<DominosaPuzzle, DominosaState> = {
  id: 'dominosa',
  title: 'Dominosa',
  blurb: 'Cut the grid into dominoes so every number pair appears once.',
  icon: `<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="26" height="11" rx="3"/><path d="M15 3v11"/><rect x="2" y="17" width="11" height="11" rx="3"/><path d="M2 22.500h11"/><g fill="currentColor" stroke="none"><circle cx="8" cy="8.500" r="1.600"/><circle cx="21" cy="6.500" r="1.600"/><circle cx="24" cy="10.500" r="1.600"/><circle cx="18" cy="10.500" r="1.600"/></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => ({ edges: new Array(p.edges.length).fill(0) }),
  isSolved: (p, s) => p.solution.every((on, e) => (s.edges[e] === PLACED) === on),
  // A square can be in one domino only, so this many dominoes cover the board.
  looksDone: (p, s) => s.edges.filter((v) => v === PLACED).length * 2 === p.numbers.length,
  mistakes: (p, s) => s.edges.flatMap((v, e) => ((v === PLACED && !p.solution[e]) || (v === SPLIT && p.solution[e]) ? [e] : [])),
  hasProgress: (_, s) => s.edges.some((v) => v !== 0),
  isValidSave: (p, s) => Array.isArray(s?.edges) && s.edges.length === p.edges.length,

  mount(ctx) {
    const { board } = ctx;
    const { max, rows, cols, numbers, edges } = ctx.puzzle;
    board.classList.add('grid-board');
    board.style.setProperty('--n', String(cols));
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Dominosa board'));
    const cells = numbers.map((num, i) => {
      const cell = el('div', 'cell');
      cell.dataset.i = String(i);
      cell.setAttribute('role', 'gridcell');
      cell.append(el('span', 'num', String(num)));
      board.append(cell);
      return cell;
    });
    const edgeAt = new Map(edges.flatMap(([a, b], e) => [[`${a}:${b}`, e], [`${b}:${a}`, e]] as [string, number][]));
    // Red is kept for a pair used twice, so the pairs' own hues run from yellow to violet.
    const hue = (a: number, b: number) => 45 + ((Math.min(a, b) * (max + 1) + Math.max(a, b)) * 97) % 250;

    /** The free square picked by a tap, waiting for a tap on its neighbour; -1 for none. */
    let picked = -1;
    /** The pair picked in the list, whose places are shown on the board; -1 for none. */
    let sought = -1;
    const pairOf = (e: number) => {
      const [a, b] = edges[e].map((i) => numbers[i]);
      return Math.min(a, b) * (max + 1) + Math.max(a, b);
    };

    // The full set, so used dominoes can be ticked off.
    const chart = el('div', 'domino-chart');
    chart.setAttribute('role', 'group');
    chart.setAttribute('aria-label', t('Domino set'));
    const tiles = new Map<number, HTMLElement>();
    for (let a = 0; a <= max; a++) {
      for (let b = a; b <= max; b++) {
        const tile = el('button', 'tile');
        tile.type = 'button';
        tile.setAttribute('aria-label', t('Pair {a} and {b}: show where it fits', { a, b }));
        tile.append(el('span', '', String(a)), el('span', '', String(b)));
        tile.addEventListener('click', () => {
          const key = a * (max + 1) + b;
          sought = sought === key ? -1 : key;
          render();
        });
        tile.style.setProperty('--h', String(hue(a, b)));
        tiles.set(a * (max + 1) + b, tile);
        chart.append(tile);
      }
    }
    ctx.fit(cols, rows);
    ctx.toolbar.append(chart, el('p', 'hint', t('Drag from one cell to its neighbour, or tap both, to place a domino; tap it to remove it. Tap the line between two cells to keep them apart.')));

    const render = () => {
      const s = ctx.state.edges;
      const owner = new Array<number>(numbers.length).fill(-1);
      const used = new Map<number, number>();
      s.forEach((v, e) => {
        if (v !== PLACED) return;
        const [a, b] = edges[e];
        owner[a] = owner[b] = e;
        const key = pairOf(e);
        used.set(key, (used.get(key) ?? 0) + 1);
      });
      const free = (e: number) => edges[e].every((c) => owner[c] < 0);
      const splitAt = (a: number, b: number) => {
        const e = edgeAt.get(`${a}:${b}`);
        return e !== undefined && s[e] === SPLIT && free(e);
      };
      const here = new Set(edges.flatMap((ends, e) => (sought >= 0 && pairOf(e) === sought && free(e) && s[e] !== SPLIT ? ends : [])));
      if (ctx.finished || owner[picked] >= 0) picked = -1;
      board.classList.remove('checked');
      cells.forEach((cell, i) => {
        const e = owner[i];
        cell.classList.toggle('picked', i === picked);
        cell.classList.toggle('here', here.has(i));
        cell.classList.toggle('split-r', i % cols < cols - 1 && splitAt(i, i + 1));
        cell.classList.toggle('split-b', splitAt(i, i + cols));
        cell.classList.toggle('placed', e >= 0);
        cell.classList.remove('wrong', 'jr', 'jb', 'jl', 'jt');
        if (e >= 0) {
          const [a, b] = edges[e];
          const other = a === i ? b : a;
          cell.style.setProperty('--h', String(hue(numbers[a], numbers[b])));
          cell.classList.add(other === i + 1 ? 'jr' : other === i - 1 ? 'jl' : other === i + cols ? 'jb' : 'jt');
          cell.classList.toggle('clash', (used.get(pairOf(e)) ?? 0) > 1);
        } else {
          cell.classList.remove('clash');
        }
        cell.setAttribute('aria-label', `${cellName(cols, i)}: ${numbers[i]}`);
      });
      for (const [key, tile] of tiles) {
        tile.setAttribute('aria-pressed', String(key === sought));
        tile.classList.toggle('used', (used.get(key) ?? 0) > 0);
        tile.classList.toggle('dup', (used.get(key) ?? 0) > 1);
      }
    };

    // Dragging from a cell onto a neighbour places (or lifts) the domino between them, and that is all a drag does,
    // so that going a square too far doesn't move it. A tap lifts the domino on that cell, picks a free one, or places
    // the domino between the picked one and its neighbour.
    let from = -1;
    let dirty = false;
    const mutate = (fn: (s: number[]) => void) => {
      if (!dirty) ctx.checkpoint();
      dirty = true;
      fn(ctx.state.edges);
      render();
    };
    const dominoOn = (cell: number) => edges.findIndex(([a, b], e) => ctx.state.edges[e] === PLACED && (a === cell || b === cell));
    const toggle = (e: number) =>
      mutate((s) => {
        if (s[e] === PLACED) {
          s[e] = 0;
          return;
        }
        for (const c of edges[e]) {
          const other = dominoOn(c);
          if (other >= 0) s[other] = 0;
        }
        s[e] = PLACED;
      });
    /** Where the finger went down, in fractions of the square it is on. */
    let down: [number, number] = [0.5, 0.5];
    const hit = (_: HTMLElement, x: number, y: number): number | null => {
      const i = cellAt(board, x, y);
      if (i !== null && from < 0) {
        const box = cells[i].getBoundingClientRect();
        down = [(x - box.left) / box.width, (y - box.top) / box.height];
      }
      return i;
    };
    /** The possible domino whose middle line the finger went down on, or -1. Near a corner it is on none. */
    const lineAt = (cell: number): number => {
      const [x, y] = down.map((v) => (v < LINE_HIT ? -1 : v > 1 - LINE_HIT ? 1 : 0));
      return !x === !y ? -1 : (edgeAt.get(`${cell}:${cell + x + y * cols}`) ?? -1);
    };
    const tap = (cell: number) => {
      const placed = dominoOn(cell);
      if (placed >= 0) return mutate((s) => (s[placed] = 0));
      const e = picked >= 0 ? edgeAt.get(`${picked}:${cell}`) : undefined;
      if (e !== undefined) return toggle(e);
      const line = lineAt(cell);
      if (line >= 0 && edges[line].every((c) => dominoOn(c) < 0)) return mutate((s) => (s[line] = s[line] === SPLIT ? 0 : SPLIT));
      picked = picked === cell ? -1 : cell;
      render();
    };
    const stop = trackStrokes(board, {
      start(cell) {
        if (ctx.finished) return false;
        from = cell;
        dirty = false;
        return true;
      },
      enter(cell) {
        const e = edgeAt.get(`${from}:${cell}`);
        picked = -1;
        if (e !== undefined && !dirty) toggle(e);
      },
      end(moved) {
        if (!moved) tap(from);
        from = -1;
        if (dirty) {
          picked = -1;
          if (edges.some((_, e) => ctx.state.edges[e] === PLACED && pairOf(e) === sought)) sought = -1;
          ctx.commit();
        }
      },
    }, hit);

    return {
      render,
      showMistakes(wrong) {
        // While Check's findings are on show, they are the only red: a pair used twice may well be right in one place.
        board.classList.add('checked');
        wrong.forEach((e) => edges[e].forEach((c) => cells[c].classList.add('wrong')));
      },
      destroy: stop,
    };
  },
};
