import { cellName, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { trackStrokes } from '../../core/pointer';
import { svgEl } from '../../core/svg';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { adjacent, clearReplaced, DEFAULT_VARIANT, joinCells, joinOf, joinTo, paintCell, pathOf, SIZES, VARIANTS, type Drawing, type NumberlinkPuzzle } from './logic';
import './style.css';

export interface NumberlinkState {
  /** Per cell: 0 or the pair number painted there (endpoints start filled in and stay locked). */
  cells: number[];
  /** The lines drawn along the paths (see `joinOf`). Saves from before they were kept have none. */
  joins?: number[];
}

/** How many colours the styles have for the pairs: as many as a board has at most. */
const COLOURS = 11;

/** The pairs whose two numbers, side by side, the player has joined directly. */
const joinedDirectly = (p: NumberlinkPuzzle, joins: number[] = []): number[] =>
  joins.filter((e) => joinCells(p.size, e).every((i) => p.ends[i])).map((e) => p.ends[e >> 1]);

export const numberlink: GameModule<NumberlinkPuzzle, NumberlinkState> = {
  id: 'numberlink',
  title: 'Numberlink',
  blurb: 'Join matching numbers with paths that fill the whole grid.',
  icon: `<svg viewBox="0 0 30 30"><path d="M7 7h9a4 4 0 014 4v10M7 23h6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><g style="fill:var(--surface)" stroke="currentColor" stroke-width="2"><circle cx="7" cy="7" r="4.500"/><circle cx="20" cy="23" r="4.500"/><circle cx="7" cy="23" r="4.500"/><circle cx="13" cy="23" r="0.01"/></g><g fill="currentColor" font-family="system-ui,sans-serif" font-weight="700" font-size="7" text-anchor="middle"><text x="7" y="9.500">1</text><text x="20" y="25.500">1</text><text x="7" y="25.500">2</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => ({ cells: p.ends.slice() }),
  isSolved: (p, s) => s.cells.every((v, i) => v === p.solution[i]),
  looksDone: (_, s) => !s.cells.includes(0),
  mistakes: (p, s) => {
    // Two numbers side by side joined directly are wrong when their path has other squares to go through.
    const short = new Set(joinedDirectly(p, s.joins).filter((k) => p.solution.filter((v) => v === k).length > 2));
    return s.cells.flatMap((v, i) => ((v !== 0 && v !== p.solution[i]) || (p.ends[i] && short.has(v)) ? [i] : []));
  },
  hasProgress: (p, s) => !!s.joins?.length || s.cells.some((v, i) => v !== p.ends[i]),
  isValidSave: (p, s) => Array.isArray(s?.cells) && s.cells.length === p.size * p.size,

  mount(ctx) {
    const { board } = ctx;
    const { size: n, ends, pairs } = ctx.puzzle;
    const cells = gridCells(board, n, t('Numberlink board'));
    cells.forEach((cell, i) => {
      if (!ends[i]) return;
      cell.classList.add('end');
      cell.append(el('span', 'tag', String(ends[i])));
    });
    const svg = svgEl('svg', { class: 'paths', viewBox: `0 0 ${n} ${n}`, 'aria-hidden': 'true' }, board);
    ctx.fit(n, n);
    ctx.toolbar.append(el('p', 'hint', t('Drag from a number to draw its path; drag back to undo it. Tap a cell to clear it, or a number to clear its path.')));

    /** Gives an element the colours of a pair (see the styles). */
    const colour = (node: HTMLElement | SVGElement, k: number) => {
      const c = ((k - 1) % COLOURS) + 1;
      node.style.setProperty('--c', `var(--p${c})`);
      node.style.setProperty('--on', `var(--on${c}, #fff)`);
    };

    const render = () => {
      const s = ctx.state.cells;
      const full = !s.includes(0);
      const linked = new Set<number>();
      const joins = new Set(ctx.state.joins);
      const direct = joinedDirectly(ctx.puzzle, ctx.state.joins);
      for (let k = 1; k <= pairs; k++) {
        // Two ends side by side touch from the start, but often their path goes round: they count once the player
        // joins them, or all is filled.
        const drawn = direct.includes(k) || s.some((v, i) => v === k && !ends[i]);
        const path = drawn || full ? pathOf(ctx.puzzle, s, k) : null;
        if (!path) continue;
        linked.add(k);
        // A finished path gets its whole line, even where the player painted it in bits.
        const mine = [...joins].filter((e) => s[e >> 1] === k);
        if (mine.length === path.length - 1) continue;
        mine.forEach((e) => joins.delete(e));
        path.slice(1).forEach((c, j) => joins.add(joinOf(path[j], c)));
      }
      drawPaths(joins);
      cells.forEach((cell, i) => {
        const k = s[i];
        colour(cell, k);
        cell.classList.toggle('painted', k > 0);
        cell.classList.toggle('linked', ends[i] > 0 && linked.has(k));
        cell.classList.remove('wrong');
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${k ? t('path {n}', { n: k }) : t('empty')}`);
      });
    };

    const xy = (i: number) => [(i % n) + 0.5, Math.floor(i / n) + 0.5];
    const drawPaths = (joins: Set<number>) => {
      svg.replaceChildren(
        ...[...joins].map((e) => {
          const [[x1, y1], [x2, y2]] = joinCells(n, e).map(xy);
          const line = svgEl('line', { x1, y1, x2, y2 });
          colour(line, ctx.state.cells[e >> 1]);
          return line;
        }),
      );
    };

    /** The stroke in progress: its colour (0 erases) and the cells it has been through, each with the board before it. */
    let stroke: { colour: number; trail: { cell: number; before: Drawing }[] } | null = null;
    let dirty = false;
    const drawing = (): Drawing => ({ cells: ctx.state.cells, joins: ctx.state.joins ?? [] });
    const put = (next: Drawing) => {
      if (next.cells === ctx.state.cells && next.joins === ctx.state.joins) return;
      if (!dirty) ctx.checkpoint();
      dirty = true;
      ctx.state.cells = next.cells;
      ctx.state.joins = next.joins;
      render();
    };
    const stop = trackStrokes(board, {
      start(i) {
        if (ctx.finished) return false;
        ctx.state.joins ??= [];
        stroke = { colour: ctx.state.cells[i], trail: [{ cell: i, before: drawing() }] };
        dirty = false;
        return true;
      },
      enter(i) {
        if (!stroke) return;
        const { colour, trail } = stroke;
        if (!colour) return put(paintCell(ctx.puzzle, drawing(), i, 0));
        const last = trail[trail.length - 1];
        // Back over the stroke's own steps: each one is taken back.
        if (trail[trail.length - 2]?.cell === i) {
          trail.pop();
          return put(last.before);
        }
        // A path that has reached its other number goes no further, and none goes through another's number.
        if ((trail.length > 1 && ends[last.cell]) || (ends[i] && ends[i] !== colour)) return;
        // Past another's number, or straight across a corner: the stroke waits to be back beside where it was.
        if (!adjacent(n, last.cell, i)) return;
        const d = drawing();
        const joinsAtLast = d.joins.filter((e) => joinCells(n, e).includes(last.cell));
        if (trail.length === 1 && !ends[last.cell] && joinsAtLast.length === 1 && joinsAtLast[0] === joinOf(last.cell, i)) {
          // From the tip of an earlier stroke back along its line: the tip goes, and the stroke carries on from here.
          stroke.trail = [{ cell: i, before: d }];
          return put(paintCell(ctx.puzzle, d, last.cell, 0));
        }
        trail.push({ cell: i, before: d });
        put(clearReplaced(ctx.puzzle, d, joinTo(ctx.puzzle, paintCell(ctx.puzzle, d, i, colour), last.cell, i), i));
      },
      end(moved) {
        if (!stroke) return;
        const { colour, trail } = stroke;
        stroke = null;
        if (!moved && colour) {
          const { cell } = trail[0];
          // A number clears its whole path.
          const gone = ends[cell] ? cells.map((_, i) => i).filter((i) => ctx.state.cells[i] === colour) : [cell];
          put(gone.reduce((d, i) => paintCell(ctx.puzzle, d, i, 0), drawing()));
        }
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
