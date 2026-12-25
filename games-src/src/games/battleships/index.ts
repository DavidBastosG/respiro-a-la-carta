import { sizeAxes } from '../../core/difficulty';
import { buildEdgeBoard, countsMet } from '../../core/edgeboard';
import { t } from '../../core/i18n';
import { cyclePaint } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { DEFAULT_VARIANT, isEnd, MIDDLE, openSides, pieceAt, SIZES, UNKNOWN, VARIANTS, WATER, type BattleshipsPuzzle } from './logic';
import './style.css';

const EMPTY = 0;
const SEA = 1;
const SHIP = 2;
/** Water the app filled in round a ship, which goes away with the ship. For everything else it is water. */
const AUTO_SEA = 3;
const NAMES = ['empty', 'water', 'ship', 'water'];
const isSea = (v: number) => v === SEA || v === AUTO_SEA;

export interface BattleshipsState {
  /** Per cell: EMPTY, SEA (water), AUTO_SEA (water the app filled in) or SHIP. Revealed cells start filled in and stay locked. */
  cells: number[];
}

const initial = (p: BattleshipsPuzzle): number[] => p.givens.map((g) => (g === UNKNOWN ? EMPTY : g === WATER ? SEA : SHIP));

/** Steps to the squares above, below, left and right, in the order `openSides` uses. */
const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const OPPOSITE = [1, 0, 3, 2];

/**
 * Lengths of the ships the player has drawn and closed off with water (or the board edge). A ship that would need a
 * revealed piece to have another shape doesn't count.
 */
function finished(n: number, cells: number[], givens: number[]): number[] {
  const out: number[] = [];
  const closed = (r: number, c: number) => r < 0 || r >= n || c < 0 || c >= n || isSea(cells[r * n + c]);
  const ship = (r: number, c: number) => r >= 0 && r < n && c >= 0 && c < n && cells[r * n + c] === SHIP;
  const ships = cells.map((v) => v === SHIP);
  const add = (from: number, step: number, len: number) => {
    const run = Array.from({ length: len }, (_, k) => from + k * step);
    if (run.every((i) => givens[i] === UNKNOWN || givens[i] === pieceAt(n, ships, i))) out.push(len);
  };
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!ship(r, c)) continue;
      const [u, l, d, rt] = [ship(r - 1, c), ship(r, c - 1), ship(r + 1, c), ship(r, c + 1)];
      if (!u && !l && !d && !rt) {
        if (closed(r - 1, c) && closed(r + 1, c) && closed(r, c - 1) && closed(r, c + 1)) add(r * n + c, 1, 1);
      } else if (!l && rt && !u && !d) {
        let e = c;
        while (ship(r, e + 1)) e++;
        if (closed(r, c - 1) && closed(r, e + 1)) add(r * n + c, 1, e - c + 1);
      } else if (!u && d && !l && !rt) {
        let e = r;
        while (ship(e + 1, c)) e++;
        if (closed(r - 1, c) && closed(e + 1, c)) add(r * n + c, n, e - r + 1);
      }
    }
  }
  return out;
}

/** Whether the ships drawn, taking every other square for water, are those of the fleet. */
function fleetMatches({ size: n, fleet, givens }: BattleshipsPuzzle, cells: number[]): boolean {
  const ships = finished(n, cells.map((v) => (v === SHIP ? SHIP : SEA)), givens);
  return ships.length === fleet.reduce((a, b) => a + b, 0) && fleet.every((want, k) => ships.filter((len) => len === k + 1).length === want);
}

/** Cells of the straight runs of ship squares longer than `longest`. */
function tooLong(n: number, cells: number[], longest: number): Set<number> {
  const out = new Set<number>();
  for (const [line, step] of [[n, 1], [1, n]]) {
    for (let k = 0; k < n; k++) {
      let run: number[] = [];
      for (let q = 0; q <= n; q++) {
        const i = k * line + q * step;
        if (q < n && cells[i] === SHIP) {
          run.push(i);
          continue;
        }
        if (run.length > longest) run.forEach((j) => out.add(j));
        run = [];
      }
    }
  }
  return out;
}

export const battleships: GameModule<BattleshipsPuzzle, BattleshipsState> = {
  id: 'battleships',
  title: 'Battleships',
  blurb: 'Find the hidden fleet from the row and column counts.',
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 9a2 2 0 012-2h10a2 2 0 012 2v0a2 2 0 01-2 2H7a2 2 0 01-2-2z" fill="currentColor"/><circle cx="23" cy="9" r="2.4" fill="currentColor"/><rect x="5" y="16" width="5" height="9" rx="2.5" fill="currentColor"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".6"><path d="M14 18c1.5-1 3-1 4.500 0s3 1 4.500 0M14 23c1.500-1 3-1 4.500 0s3 1 4.500 0"/></g></svg>`,
  variants: VARIANTS.map(({ id, label }) => ({ id, label })),
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES.map(({ id, label }) => ({ id, label }))),
  settings: [{ id: 'autowater', label: 'Auto-fill water diagonal to ships', default: true }],
  newState: (p) => ({ cells: initial(p) }),
  isSolved: (p, s) => s.cells.every((v, i) => (v === SHIP) === p.solution[i]),
  looksDone: (p, s) =>
    countsMet(p.size, s.cells.map((v) => v === SHIP), p.rowCounts, p.colCounts) &&
    (fleetMatches(p, s.cells) || t('The numbers fit but the fleet doesn’t: compare your ships with the list.')),
  mistakes: (p, s) =>
    s.cells.flatMap((v, i) =>
      p.givens[i] === UNKNOWN && ((v === SHIP && !p.solution[i]) || (isSea(v) && p.solution[i])) ? [i] : [],
    ),
  hasProgress: (p, s) => s.cells.some((v, i) => p.givens[i] === UNKNOWN && v !== EMPTY),
  isValidSave: (p, s) => Array.isArray(s?.cells) && s.cells.length === p.size * p.size,

  mount(ctx) {
    const { board } = ctx;
    const { size: n, fleet, givens, rowCounts, colCounts } = ctx.puzzle;
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Battleships board'));
    const eb = buildEdgeBoard(board, n, n, { top: true, left: true });
    eb.cells.forEach((cell) => cell.append(el('span', 'ship')));
    eb.top.forEach((c, k) => (c.textContent = String(colCounts[k])));
    eb.left.forEach((c, k) => (c.textContent = String(rowCounts[k])));
    ctx.fit(eb.cols, eb.rows);

    // The fleet, longest ships first; ships tick off as the player closes them in.
    const fleetBox = el('div', 'fleet');
    fleetBox.setAttribute('role', 'group');
    fleetBox.setAttribute('aria-label', t('Fleet'));
    const fleetShips: { len: number; nth: number; node: HTMLElement }[] = [];
    for (let len = fleet.length; len >= 1; len--) {
      for (let nth = 0; nth < fleet[len - 1]; nth++) {
        const node = el('span', 'fleet-ship');
        for (let k = 0; k < len; k++) node.append(el('i'));
        fleetBox.append(node);
        fleetShips.push({ len, nth, node });
      }
    }
    ctx.toolbar.append(fleetBox, el('p', 'hint', t('Tap: water → ship → clear. Drag to paint.')));

    const render = () => {
      const s = ctx.state.cells;
      const shipAt = (r: number, c: number) => r >= 0 && r < n && c >= 0 && c < n && s[r * n + c] === SHIP;
      const rows = new Array(n).fill(0);
      const cols = new Array(n).fill(0);
      const long = tooLong(n, s, fleet.length);
      eb.cells.forEach((cell, i) => {
        const r = Math.floor(i / n);
        const c = i % n;
        const v = s[i];
        cell.classList.toggle('is-water', isSea(v));
        cell.classList.toggle('is-ship', v === SHIP);
        cell.classList.toggle('given', givens[i] !== UNKNOWN);
        cell.classList.remove('wrong');
        let clash = false;
        if (v === SHIP) {
          rows[r]++;
          cols[c]++;
          // A revealed piece keeps its shape whatever is put next to it, and the square that contradicts it is marked.
          const mine = openSides(givens[i]);
          let refused = false;
          const [u, d, l, rt] = SIDES.map(([dr, dc], k) => {
            if (!mine[k] || !shipAt(r + dr, c + dc)) return mine[k] && isEnd(givens[i]);
            const open = openSides(givens[(r + dr) * n + c + dc])[OPPOSITE[k]];
            refused ||= !open;
            return open;
          });
          const pad = 3;
          const el0 = cell.firstElementChild as HTMLElement;
          el0.style.inset = `${u ? 0 : pad}px ${rt ? 0 : pad}px ${d ? 0 : pad}px ${l ? 0 : pad}px`;
          // A revealed middle piece is square even before its neighbours are known.
          const rad = (a: boolean, b: boolean) => (a || b || givens[i] === MIDDLE ? '0' : '50%');
          el0.style.borderRadius = `${rad(u, l)} ${rad(u, rt)} ${rad(d, rt)} ${rad(d, l)}`;
          clash =
            givens[i] === UNKNOWN &&
            (refused ||
              long.has(i) ||
              shipAt(r - 1, c - 1) || shipAt(r - 1, c + 1) || shipAt(r + 1, c - 1) || shipAt(r + 1, c + 1) ||
              ((shipAt(r, c - 1) || shipAt(r, c + 1)) && (shipAt(r - 1, c) || shipAt(r + 1, c))));
        }
        cell.classList.toggle('clash', clash);
        cell.setAttribute('aria-label', `${t('Row {r}, column {c}', { r: r + 1, c: c + 1 })}: ${t(NAMES[v])}${givens[i] !== UNKNOWN ? `, ${t('given')}` : ''}`);
      });
      const mark = (clue: HTMLElement, have: number, want: number) => {
        clue.classList.toggle('done', have === want);
        clue.classList.toggle('bad', have > want);
      };
      eb.top.forEach((c, k) => mark(c, cols[k], colCounts[k]));
      eb.left.forEach((c, k) => mark(c, rows[k], rowCounts[k]));
      const have = new Array(fleet.length + 1).fill(0);
      for (const len of finished(n, s, givens)) if (len <= fleet.length) have[len]++;
      const solved = battleships.isSolved(ctx.puzzle, ctx.state);
      for (const { len, nth, node } of fleetShips) {
        node.classList.toggle('found', solved || nth < have[len]);
        // More of a size closed off than the fleet has.
        node.classList.toggle('over', !solved && have[len] > fleet[len - 1]);
      }
    };

    const diagonals = (i: number): number[] => {
      const [r, c] = [Math.floor(i / n), i % n];
      return [[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([dr, dc]) => {
        const [rr, cc] = [r + dr, c + dc];
        return rr >= 0 && rr < n && cc >= 0 && cc < n ? [rr * n + cc] : [];
      });
    };
    const stop = cyclePaint({
      board,
      canEdit: () => !ctx.finished,
      locked: (i) => givens[i] !== UNKNOWN,
      cells: () => ctx.state.cells,
      empty: EMPTY,
      put: (i, v) => {
        const cells = ctx.state.cells;
        const had = cells[i] === SHIP;
        // A drag that sets off from the app's water paints the player's own.
        cells[i] = v === AUTO_SEA ? SEA : v;
        // Ships never touch diagonally, so those squares are always water.
        if (v === SHIP && ctx.setting('autowater')) {
          for (const j of diagonals(i)) if (cells[j] === EMPTY) cells[j] = AUTO_SEA;
        } else if (had) {
          for (const j of diagonals(i)) if (cells[j] === AUTO_SEA && !diagonals(j).some((k) => cells[k] === SHIP)) cells[j] = EMPTY;
        }
      },
      next: (v) => (isSea(v) ? SHIP : (v + 1) % 3),
      checkpoint: ctx.checkpoint,
      changed: render,
      commit: ctx.commit,
    });

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((i) => eb.cells[i].classList.add('wrong')),
      destroy: stop,
    };
  },
};
