import { cellName } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { buildEdgeBoard, countsMet } from '../../core/edgeboard';
import { t } from '../../core/i18n';
import { EMPTY, MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import type { GameModule } from '../../core/types';
import { DEFAULT_VARIANT, SIZES, VARIANTS, type TentsPuzzle } from './logic';
import './style.css';

const TENT = MARKED;
const GRASS = RULED_OUT;
const NAMES = ['empty', 'tent', 'grass'];

const TREE_SVG = `<svg class="tree" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l6 8h-3l5 7H4l5-7H6z" fill="currentColor"/><rect x="10.5" y="17" width="3" height="5" style="fill:var(--trunk)"/></svg>`;
const TENT_SVG = `<svg class="tent" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L2.5 20h19z" fill="currentColor"/><path d="M12 10l-3.2 10h6.4z" style="fill:var(--surface)"/></svg>`;

/** Tents that touch another tent, even diagonally. */
function touching(n: number, cells: number[]): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== TENT) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < n && cc >= 0 && cc < n && cells[rr * n + cc] === TENT) out.add(i).add(rr * n + cc);
    }
  }
  return out;
}

/** Tents with no tree beside them, and trees with no room left beside them for one. */
function unmatched(n: number, trees: boolean[], cells: number[]): Set<number> {
  const out = new Set<number>();
  cells.forEach((v, i) => {
    const beside = [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < n * n);
    if (trees[i] ? beside.every((j) => trees[j] || cells[j] === GRASS) : v === TENT && !beside.some((j) => trees[j])) out.add(i);
  });
  return out;
}

export const tents: GameModule<TentsPuzzle, MarkState> = {
  id: 'tents',
  title: 'Tents',
  blurb: 'Pitch one tent beside every tree; tents never touch.',
  icon: `<svg viewBox="0 0 30 30"><path d="M8 3l5 7H10.5l4 6H3l4-6H4.5z" fill="currentColor" opacity=".55"/><path d="M20 12l8 15H12z" fill="currentColor"/><path d="M20 19l-2.6 8h5.2z" style="fill:var(--surface)"/></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  settings: [{ id: 'autoGrass', label: 'Auto-grass the squares around a tent', default: true }],
  ...markRules<TentsPuzzle>(),
  looksDone: (p, s) => countsMet(p.size, s.cells.map((v) => v === TENT), p.rowCounts, p.colCounts),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, trees, rowCounts, colCounts } = ctx.puzzle;
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Tents board'));
    const eb = buildEdgeBoard(board, n, n, { top: true, left: true });
    eb.cells.forEach((cell, i) => {
      if (trees[i]) {
        cell.classList.add('tree-cell');
        cell.innerHTML = TREE_SVG;
      } else {
        cell.innerHTML = `${TENT_SVG}<span class="grass-dot"></span>`;
      }
    });
    eb.top.forEach((c, k) => (c.textContent = String(colCounts[k])));
    eb.left.forEach((c, k) => (c.textContent = String(rowCounts[k])));
    ctx.fit(eb.cols, eb.rows);

    const render = () => {
      const s = ctx.state.cells;
      const clash = new Set([...touching(n, s), ...unmatched(n, trees, s)]);
      // Squares around a tent can't hold one: shown as fainter grass, derived and never saved. A tap still pitches a tent.
      const auto = new Set<number>();
      if (ctx.setting('autoGrass')) {
        s.forEach((v, i) => {
          if (v !== TENT) return;
          const r = Math.floor(i / n);
          const c = i % n;
          for (let rr = Math.max(0, r - 1); rr <= Math.min(n - 1, r + 1); rr++) {
            for (let cc = Math.max(0, c - 1); cc <= Math.min(n - 1, c + 1); cc++) {
              const j = rr * n + cc;
              if (!trees[j] && s[j] === EMPTY) auto.add(j);
            }
          }
        });
      }
      const rows = new Array(n).fill(0);
      const cols = new Array(n).fill(0);
      s.forEach((v, i) => {
        if (v === TENT) {
          rows[Math.floor(i / n)]++;
          cols[i % n]++;
        }
      });
      eb.cells.forEach((cell, i) => {
        const v = s[i];
        cell.classList.toggle('is-tent', v === TENT);
        cell.classList.toggle('is-grass', v === GRASS || auto.has(i));
        cell.classList.toggle('auto', auto.has(i));
        cell.classList.toggle('clash', clash.has(i));
        cell.classList.remove('wrong');
        const what = trees[i] ? t('tree') : t(auto.has(i) ? 'grass' : NAMES[v]);
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${what}`);
      });
      const mark = (clue: HTMLElement, have: number, want: number) => {
        clue.classList.toggle('done', have === want);
        clue.classList.toggle('bad', have > want);
      };
      eb.top.forEach((c, k) => mark(c, cols[k], colCounts[k]));
      eb.left.forEach((c, k) => mark(c, rows[k], rowCounts[k]));
    };

    return mountMarks(ctx, { cells: eb.cells, hint: t('Tap: tent → grass → clear. Drag to add grass.'), render, dragValue: GRASS, locked: (i) => trees[i] });
  },
};
