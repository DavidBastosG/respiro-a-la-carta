import { cellName, gridCells } from '../../core/board';
import { svgEl, type SvgAttrs } from '../../core/svg';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { trackStrokes } from '../../core/pointer';
import type { GameModule } from '../../core/types';
import { el, TEXT_DY } from '../../core/util';
import { cellEdges, edgeCells, edgeCount } from '../masyu/logic';
import { DEFAULT_VARIANT, pieceErrors, SIZES, VARIANTS, type TrailPuzzle } from './logic';
import './style.css';

export interface TrailState {
  /** Per edge (see masyu `edgeCount`): 1 = a line drawn between its two cells. */
  links: number[];
}

/** While dragging, a finger this close to a cell's centre (in cells) is on it: cutting a corner doesn't count. */
const REACH = 0.4;
/** Still, a cell passed this close to its centre joins the ones before and after it when a turn is cut short. */
const BRUSH = 0.6;
/** A finger that moved less than this (in cells) between going down and up has tapped. */
const TAP_SLACK = 0.2;

export const trail: GameModule<TrailPuzzle, TrailState> = {
  id: 'trail',
  title: 'Trail',
  blurb: 'Draw one path through every cell, passing the numbers in order.',
  icon: `<svg viewBox="0 0 30 30"><path d="M7 7h12a4 4 0 010 8H11a4 4 0 000 8h12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><g fill="currentColor"><circle cx="7" cy="7" r="4.500"/><circle cx="15" cy="15" r="4.500"/><circle cx="23" cy="23" r="4.500"/></g><g style="fill:var(--surface)" font-family="system-ui,sans-serif" font-weight="700" font-size="7" text-anchor="middle"><text x="7" y="9.500">1</text><text x="15" y="17.500">2</text><text x="23" y="25.500">3</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => ({ links: new Array(edgeCount(p.size)).fill(0) }),
  isSolved: (p, s) => p.links.every((on, e) => (s.links[e] === 1) === on),
  looksDone: (p, s) => {
    // Along the path from 1: at the last number it looks finished, whatever it has left out.
    const seen = new Set<number>();
    for (let at = p.marks.indexOf(1); ; ) {
      seen.add(at);
      const on = cellEdges(p.size, at).filter((e) => e >= 0 && s.links[e]);
      const next = on.flatMap((e) => edgeCells(p.size, e)).find((c) => !seen.has(c));
      if (on.length > 2) return false;
      if (next === undefined) break;
      at = next;
    }
    if (p.marks[[...seen].at(-1)!] !== p.count) return false;
    if (seen.size === p.size * p.size) return true;
    const all = p.marks.every((_, i) => cellEdges(p.size, i).some((e) => e >= 0 && s.links[e]));
    return t(all ? 'Every square has to be on the same path.' : 'The path has to go through every square.');
  },
  mistakes: (p, s) => s.links.flatMap((v, e) => (v && !p.links[e] ? [e] : [])),
  hasProgress: (_, s) => s.links.some(Boolean),
  isValidSave: (p, s) => Array.isArray(s?.links) && s.links.length === edgeCount(p.size),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, marks, count } = ctx.puzzle;
    const total = edgeCount(n);
    const cells = gridCells(board, n, t('Trail board'));

    // The path and the numbers are one drawing laid over the grid, with a cell's centre at (column + ½, row + ½).
    const svg = svgEl('svg', { class: 'trail-art', viewBox: `0 0 ${n} ${n}`, 'aria-hidden': 'true' });
    const make = (tag: string, attrs: SvgAttrs, text?: string) => svgEl(tag, attrs, svg, text);
    const xy = (i: number): [number, number] => [(i % n) + 0.5, Math.floor(i / n) + 0.5];
    const ends = Array.from({ length: total }, (_, e) => edgeCells(n, e));
    const lineEls = ends.map(([a, b]) => {
      const [[x1, y1], [x2, y2]] = [xy(a), xy(b)];
      return make('line', { x1, y1, x2, y2, class: 'ln' });
    });
    const discEls = marks.map((m, i) => {
      if (!m) return null;
      const [cx, cy] = xy(i);
      const disc = make('circle', { cx, cy, r: 0.33, class: 'disc' });
      make('text', { x: cx, y: cy, dy: TEXT_DY, class: 'num' }, String(m));
      return disc;
    });
    board.append(svg);
    ctx.fit(n, n);
    ctx.toolbar.append(el('p', 'hint', t('Drag from cell to cell to draw the path. Drag over a line to erase it, or tap a cell to clear its lines.')));

    const around = marks.map((_, i) => cellEdges(n, i).filter((e) => e >= 0));
    const edgeBetween = (a: number, b: number): number => around[a].find((e) => ends[e].includes(b)) ?? -1;
    const most = (i: number) => (marks[i] === 1 || marks[i] === count ? 1 : 2);

    const render = () => {
      const s = ctx.state.links;
      const degree = around.map((es) => es.filter((e) => s[e]).length);
      // Follow the path from 1 for as long as it is a plain line: that part is drawn stronger.
      const main = new Uint8Array(total);
      const reached = new Uint8Array(n * n);
      const outOfOrder = new Uint8Array(n * n);
      let next = 1;
      for (let prev = -1, cur = marks.indexOf(1); cur >= 0 && !reached[cur] && degree[cur] <= 2; ) {
        reached[cur] = 1;
        if (marks[cur]) {
          if (marks[cur] !== next) outOfOrder[cur] = 1;
          next = marks[cur] + 1;
        }
        const e = around[cur].find((x) => s[x] && !ends[x].includes(prev)) ?? -1;
        if (e < 0) break;
        main[e] = 1;
        [prev, cur] = [cur, ends[e].find((c) => c !== cur)!];
      }
      const wrongPieces = pieceErrors(ctx.puzzle, s);
      lineEls.forEach((ln, e) => ln.setAttribute('class', `ln${s[e] ? ' on' : ''}${main[e] ? ' main' : ''}`));
      cells.forEach((cell, i) => {
        const bad = degree[i] > most(i) || outOfOrder[i] === 1 || wrongPieces.has(i);
        cell.classList.toggle('on', degree[i] > 0);
        cell.classList.toggle('bad', bad);
        discEls[i]?.setAttribute('class', `disc${reached[i] && degree[i] ? ' reached' : ''}${bad ? ' bad' : ''}`);
        const where = cellName(n, i);
        const what = marks[i] ? t('number {n}', { n: marks[i] }) : t('empty');
        cell.setAttribute('aria-label', `${where}: ${what}, ${t(degree[i] === 1 ? '{n} line' : '{n} lines', { n: degree[i] })}`);
      });
    };

    /**
     * The stroke in progress: where the finger is, whether it set off from the end of a line, whether it draws or
     * erases, and the lines it has drawn.
     */
    let stroke: { at: number; tip: boolean; paint: number | null; drawn: number[]; dirty: boolean; down: [number, number] } | null = null;
    /** Where the finger last was, in cells from the board's corner. */
    let finger: [number, number] = [0, 0];
    const set = (e: number, v: number) => {
      if (ctx.state.links[e] === v) return;
      if (!stroke!.dirty) ctx.checkpoint();
      stroke!.dirty = true;
      ctx.state.links[e] = v;
    };
    /** The cells the finger has brushed past since the last one it was on. */
    const brushed = new Set<number>();
    const hit = (_: HTMLElement, x: number, y: number): number | null => {
      const box = board.getBoundingClientRect();
      // Measured from the first cell: the board's border is outside its cells.
      const first = cells[0].getBoundingClientRect();
      const size = first.width;
      const [col, row] = [(x - first.left) / size, (y - first.top) / size];
      finger = [col, row];
      if (x < box.left || y < box.top || x > box.right || y > box.bottom) return null;
      const [c, r] = [Math.min(n - 1, Math.max(0, Math.floor(col))), Math.min(n - 1, Math.max(0, Math.floor(row)))];
      const off = Math.hypot(col - c - 0.5, row - r - 0.5);
      if (stroke && off > REACH) {
        if (off < BRUSH) brushed.add(r * n + c);
        return null;
      }
      return r * n + c;
    };
    const stop = trackStrokes(
      board,
      {
        start(i) {
          if (ctx.finished) return false;
          const tip = around[i].filter((e) => ctx.state.links[e]).length === 1;
          brushed.clear();
          stroke = { at: i, tip, paint: null, drawn: [], dirty: false, down: finger };
          return true;
        },
        enter: function enter(i) {
          if (!stroke) return;
          const { at } = stroke;
          const corner = [...brushed].find((c) => edgeBetween(at, c) >= 0 && edgeBetween(c, i) >= 0);
          brushed.clear();
          if (corner !== undefined && edgeBetween(at, i) < 0) enter(corner);
          const e = edgeBetween(stroke.at, i);
          stroke.at = i;
          // A jump to a cell that isn't next door draws nothing.
          if (e < 0) return;
          if (stroke.paint === 1 && stroke.drawn[stroke.drawn.length - 1] === e) {
            // Going back over the line just drawn takes it away again.
            stroke.drawn.pop();
            set(e, 0);
          } else {
            const on = ctx.state.links[e] === 1;
            // From the end of a line the player can back up along it and turn off: it erases, and then draws again.
            if (stroke.tip && !stroke.drawn.length) stroke.paint = on ? 0 : 1;
            stroke.paint ??= on ? 0 : 1;
            if (stroke.paint === 1 && !ctx.state.links[e]) stroke.drawn.push(e);
            set(e, stroke.paint);
          }
          render();
        },
        end(moved) {
          if (!stroke) return;
          // A tap clears the cell. A drag that stopped short of the next cell is not a tap, and does nothing.
          const still = Math.hypot(finger[0] - stroke.down[0], finger[1] - stroke.down[1]) < TAP_SLACK;
          if (!moved && still) for (const e of around[stroke.at]) set(e, 0);
          const { dirty } = stroke;
          stroke = null;
          if (dirty) ctx.commit();
        },
      },
      hit,
    );

    return {
      render,
      showMistakes: (wrong) => wrong.forEach((e) => lineEls[e].classList.add('wrong')),
      destroy: stop,
    };
  },
};
