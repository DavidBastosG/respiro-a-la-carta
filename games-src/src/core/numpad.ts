import { trackStrokes } from './pointer';
import type { GameContext } from './types';
import { el } from './util';
import { t } from './i18n';

/** Player state for the number-entry games (Sudoku, Calcudoku, Kakuro…). */
export interface PadState {
  /** Per cell: 0 = empty, otherwise the digit (givens included). */
  values: number[];
  /** Per cell: pencil marks, bit d set for digit d. */
  notes: number[];
}

export const newPadState = (givens: number[]): PadState => ({ values: [...givens], notes: givens.map(() => 0) });

/** Filled, non-given cells whose digit differs from the solution. */
export const padMistakes = (givens: number[], solution: number[], s: PadState): number[] =>
  s.values.flatMap((v, i) => (v && !givens[i] && v !== solution[i] ? [i] : []));

export const padSolved = (solution: number[], s: PadState): boolean => s.values.every((v, i) => v === solution[i]);

/** Every square has a number in it. `solution` has 0 where none goes. */
export const padFull = (solution: number[], s: PadState): boolean => solution.every((v, i) => !v || s.values[i] > 0);

export const padProgress = (givens: number[], s: PadState): boolean =>
  s.values.some((v, i) => v && !givens[i]) || s.notes.some((n) => n);

export const padValidSave = (cells: number, s: PadState): boolean =>
  Array.isArray(s?.values) && Array.isArray(s?.notes) && s.values.length === cells && s.notes.length === cells;

export interface PadOptions {
  ctx: GameContext<unknown, PadState>;
  /** Board element per cell index, or null for cells that take no input (e.g. Kakuro clues). */
  cells: (HTMLElement | null)[];
  /** Digits 1..max. */
  max: number;
  /** Given cells can be selected but not changed. */
  locked(i: number): boolean;
  /** Cells that may not repeat this cell's digit: entering a digit clears it from their notes. */
  peers(i: number): number[];
  /** Cells to shade around the selection (defaults to `peers`). */
  related?(i: number): number[];
  /** How many times each digit appears in a solved grid; its pad button dims once placed that often. */
  digitTotal?: number;
  /** The largest digit this cell can hold, when that is less than `max`: its pad dims the rest and notes refuse them. */
  limit?(i: number): number;
  /** Called after selection or content changes (e.g. to update a helper panel). */
  onChange?(selected: number | null): void;
}

export interface Pad {
  render(): void;
  showMistakes(cells: number[]): void;
  /** Leaves no cell selected. */
  deselect(): void;
  destroy(): void;
}

/**
 * Select-a-cell-then-tap-a-digit input with notes, shared by the number games.
 * Draws digits and notes into `.val` / `.notes` children of each cell and the
 * number pad into the toolbar. Never brings up the on-screen keyboard, but a
 * physical one works too: digits enter, Backspace / Delete erase, arrows move
 * the selection and N toggles notes.
 */
export function mountPad(opts: PadOptions): Pad {
  const { ctx, cells, max } = opts;
  const related = opts.related ?? opts.peers;
  let selected: number | null = null;
  let notesMode = false;
  /** What Check found, by cell, with the number it found there: the mark stays until that number changes. */
  let wrong = new Map<number, number>();

  // What a screen reader says for each cell: where it is (as the game put it, or its row and column), and then
  // what it holds, which `render` keeps up to date.
  const side = Math.round(Math.sqrt(cells.length));
  const where = cells.map(
    (cell, i) => cell?.getAttribute('aria-label') ?? t('Row {r}, column {c}', { r: Math.floor(i / side) + 1, c: (i % side) + 1 }),
  );
  const describe = (i: number): string => {
    const { values, notes } = ctx.state;
    const pencilled = Array.from({ length: max }, (_, k) => k + 1).filter((d) => (notes[i] >> d) & 1);
    const holds = values[i] ? String(values[i]) : pencilled.length ? t('notes {list}', { list: pencilled.join(' ') }) : t('empty');
    return `${where[i]}: ${holds}${opts.locked(i) ? `, ${t('given')}` : ''}`;
  };

  const noteCols = max <= 4 ? 2 : 3;
  for (const cell of cells) {
    if (!cell) continue;
    const notes = el('div', 'notes');
    notes.style.setProperty('--note-cols', String(noteCols));
    notes.style.setProperty('--note-rows', String(Math.ceil(max / noteCols)));
    for (let d = 1; d <= max; d++) notes.append(el('span', '', ''));
    cell.append(el('span', 'val'), notes);
  }

  // Number pad: digits plus erase, and a notes toggle.
  const pad = el('div', 'numpad');
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', t('Number pad'));
  const cols = max <= 6 ? max + 1 : Math.ceil((max + 1) / 2);
  pad.style.setProperty('--pad-cols', String(cols));
  const digitBtns: HTMLButtonElement[] = [];
  for (let d = 1; d <= max; d++) {
    const b = el('button', 'pad-btn', String(d));
    b.type = 'button';
    b.addEventListener('click', () => enter(d));
    digitBtns.push(b);
    pad.append(b);
  }
  const erase = el('button', 'pad-btn pad-erase', '⌫');
  erase.type = 'button';
  erase.setAttribute('aria-label', t('Erase'));
  erase.addEventListener('click', () => clear());
  pad.append(erase);

  const modes = el('div', 'pad-modes');
  const notesBtn = el('button', 'tool notes-toggle');
  notesBtn.type = 'button';
  notesBtn.append(el('span', 'pencil', '✎'), el('span', '', t('Notes')));
  // Shortcut hint, shown only once a physical keyboard is likely (fine pointer) or proven (a key press).
  const notesKey = el('kbd', 'key-hint', 'N');
  notesKey.hidden = !matchMedia('(pointer: fine)').matches;
  notesBtn.append(notesKey);
  const toggleNotes = () => {
    notesMode = !notesMode;
    renderPad();
  };
  notesBtn.addEventListener('click', toggleNotes);
  modes.append(notesBtn);
  // One box for both, so a short screen can stand the notes button beside the pad (see `.pad` in the styles).
  const box = el('div', 'pad');
  box.append(modes, pad);
  ctx.toolbar.append(box);

  const editable = (i: number | null): i is number => i !== null && !ctx.finished && !opts.locked(i);

  /** Says why a number can't go in, rather than leaving the pad looking broken. */
  function refuse() {
    if (ctx.finished) return;
    ctx.tell(t(selected === null ? 'Tap a square first.' : 'That number is given and can’t change.'));
  }

  const tooBig = (limit: number) => t('This square only goes up to {n}.', { n: limit });

  function enter(d: number) {
    if (!editable(selected)) return refuse();
    const i = selected;
    const s = ctx.state;
    const limit = opts.limit?.(i) ?? max;
    if (notesMode && !s.values[i]) {
      if (d > limit) return ctx.tell(tooBig(limit));
      ctx.checkpoint();
      ctx.state.notes[i] ^= 1 << d;
    } else if (notesMode) {
      return ctx.tell(t('This square has a number. Erase it to add notes.'));
    } else {
      ctx.checkpoint();
      const next = ctx.state;
      if (next.values[i] === d) {
        next.values[i] = 0;
      } else {
        next.values[i] = d;
        for (const j of opts.peers(i)) next.notes[j] &= ~(1 << d);
      }
    }
    ctx.commit();
    // The pad dims the numbers too big for the square but still takes them: say why it came out red.
    if (d > limit && ctx.state.values[i] === d) ctx.tell(tooBig(limit));
  }

  function clear() {
    if (!editable(selected)) return refuse();
    const i = selected;
    if (!ctx.state.values[i] && !ctx.state.notes[i]) return;
    ctx.checkpoint();
    const s = ctx.state;
    if (s.values[i]) s.values[i] = 0;
    else s.notes[i] = 0;
    ctx.commit();
  }

  function renderPad() {
    notesBtn.setAttribute('aria-pressed', String(notesMode));
    pad.classList.toggle('notes-on', notesMode);
    const limit = selected === null ? max : (opts.limit?.(selected) ?? max);
    digitBtns.forEach((b, k) => b.classList.toggle('over', k + 1 > limit));
    if (opts.digitTotal) {
      const counts = new Array(max + 1).fill(0);
      for (const v of ctx.state.values) counts[v]++;
      // On a full board that isn't right yet every number is needed again to swap some round.
      const full = cells.every((cell, i) => !cell || ctx.state.values[i] > 0);
      digitBtns.forEach((b, k) => b.classList.toggle('done', !full && counts[k + 1] >= opts.digitTotal!));
    }
  }

  function render() {
    const { values, notes } = ctx.state;
    if (ctx.finished) wrong.clear();
    for (const [i, v] of wrong) if (values[i] !== v) wrong.delete(i);
    const sel = selected;
    const rel = new Set(sel === null ? [] : related(sel));
    const selValue = sel === null ? 0 : values[sel];
    cells.forEach((cell, i) => {
      if (!cell) return;
      const v = values[i];
      const val = cell.querySelector('.val')!;
      val.textContent = v ? String(v) : '';
      const noteEls = cell.querySelector('.notes')!.children;
      for (let d = 1; d <= max; d++) {
        const on = !v && (notes[i] >> d) & 1;
        noteEls[d - 1].textContent = on ? String(d) : '';
        noteEls[d - 1].classList.toggle('hit', !!on && d === selValue);
      }
      const clash = !!v && opts.peers(i).some((j) => values[j] === v);
      cell.classList.toggle('given', opts.locked(i));
      cell.classList.toggle('sel', i === sel);
      cell.classList.toggle('rel', rel.has(i) && i !== sel);
      cell.classList.toggle('same', !!selValue && v === selValue && i !== sel);
      cell.classList.toggle('clash', clash);
      cell.classList.toggle('wrong', wrong.has(i));
      cell.setAttribute('aria-selected', String(i === sel));
      cell.setAttribute('aria-label', describe(i));
    });
    renderPad();
    opts.onChange?.(sel);
  }

  const stop = trackStrokes(ctx.board, {
    start(i) {
      if (!cells[i]) return false;
      selected = i;
      render();
      return true;
    },
    enter(i) {
      if (!cells[i]) return;
      selected = i;
      render();
    },
    end() {},
  });

  // The cells form a square grid in row order; arrows skip cells that take no input.
  const ARROWS: Record<string, [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  function move([dr, dc]: [number, number]) {
    if (selected === null) {
      const first = cells.findIndex(Boolean);
      if (first < 0) return;
      selected = first;
    } else {
      let r = Math.floor(selected / side) + dr;
      let c = (selected % side) + dc;
      while (r >= 0 && r < side && c >= 0 && c < side && !cells[r * side + c]) {
        r += dr;
        c += dc;
      }
      if (r < 0 || r >= side || c < 0 || c >= side) return;
      selected = r * side + c;
    }
    render();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    notesKey.hidden = false;
    const arrow = ARROWS[e.key];
    const erase = e.key === 'Backspace' || e.key === 'Delete';
    const digit = /^[1-9]$/.test(e.key) && +e.key <= max ? +e.key : 0;
    const notes = e.key.toLowerCase() === 'n';
    if (!arrow && !erase && !digit && !notes) return;
    e.preventDefault();
    if (arrow) move(arrow);
    // A held key repeats: fine for moving around, but a digit or N would flip on and off.
    else if (e.repeat) return;
    else if (erase) clear();
    else if (digit) enter(digit);
    else toggleNotes();
  };
  document.addEventListener('keydown', onKey);

  return {
    render,
    showMistakes(found) {
      wrong = new Map(found.map((i) => [i, ctx.state.values[i]]));
      render();
    },
    deselect() {
      selected = null;
      render();
    },
    destroy() {
      stop();
      document.removeEventListener('keydown', onKey);
    },
  };
}

/** Cells in the same row, column or box of a square grid (box = 0 for no boxes; boxes are `box` × `boxCols`). */
export function gridPeers(n: number, box = 0, boxCols = box): (i: number) => number[] {
  const cache: number[][] = [];
  return (i) => {
    if (cache[i]) return cache[i];
    const r = Math.floor(i / n);
    const c = i % n;
    const out = new Set<number>();
    for (let k = 0; k < n; k++) {
      out.add(r * n + k);
      out.add(k * n + c);
    }
    if (box) {
      const br = r - (r % box);
      const bc = c - (c % boxCols);
      for (let dr = 0; dr < box; dr++) for (let dc = 0; dc < boxCols; dc++) out.add((br + dr) * n + bc + dc);
    }
    out.delete(i);
    return (cache[i] = [...out]);
  };
}
