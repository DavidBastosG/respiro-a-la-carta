import { cellName, gridCells } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { MARKED, RULED_OUT, markRules, mountMarks, type MarkState } from '../../core/marks';
import { REGION_HUES, regionWalls, tintRegions } from '../../core/regions';
import type { GameModule } from '../../core/types';
import { DEFAULT_VARIANT, SIZES, VARIANTS, type NorinoriPuzzle } from './logic';
import './style.css';

const SHADED = MARKED;
const DOT = RULED_OUT;
const NAMES = ['empty', 'shaded', 'unshaded'];

/** Two shaded squares in every region. */
const twoEach = (regions: number[], cells: number[]): boolean => {
  const count = new Map(regions.map((g) => [g, 0]));
  cells.forEach((v, i) => v === SHADED && count.set(regions[i], count.get(regions[i])! + 1));
  return [...count.values()].every((c) => c === 2);
};

export const norinori: GameModule<NorinoriPuzzle, MarkState> = {
  id: 'norinori',
  title: 'Norinori',
  blurb: 'Shade two cells in every region, in dominoes that never touch.',
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 2v13H2M15 15v13" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="5" width="7" height="3.5" rx="1" fill="currentColor"/><rect x="19" y="5" width="3.5" height="7" rx="1" fill="currentColor"/><rect x="5" y="19.5" width="3.5" height="7" rx="1" fill="currentColor"/><rect x="18" y="22" width="7" height="3.5" rx="1" fill="currentColor"/></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  ...markRules<NorinoriPuzzle>(),
  looksDone: (p, s) => twoEach(p.regions, s.cells),

  mount(ctx) {
    const { board } = ctx;
    const { size: n, regions } = ctx.puzzle;
    const tint = tintRegions(n, regions);
    const cells = gridCells(board, n, t('Norinori board'));
    cells.forEach((cell, i) => cell.style.setProperty('--tint', `color-mix(in srgb, hsl(${REGION_HUES[tint[i]]} 75% 55%) 20%, var(--surface))`));
    board.append(regionWalls(n, regions));
    ctx.fit(n, n);

    const beside = cells.map((_, i) => [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < n * n));

    const render = () => {
      const s = ctx.state.cells;
      const perRegion = new Map<number, number>();
      s.forEach((v, i) => v === SHADED && perRegion.set(regions[i], (perRegion.get(regions[i]) ?? 0) + 1));
      const partners = beside.map((js) => js.filter((j) => s[j] === SHADED));
      const placed = twoEach(regions, s);
      /** More than a domino, or a square alone with nowhere left for its other half. */
      const misfit = (i: number): boolean =>
        partners[i].length > 1 ||
        partners[i].some((j) => partners[j].length > 1) ||
        (!partners[i].length && (placed || beside[i].every((j) => s[j] === DOT)));
      cells.forEach((cell, i) => {
        const v = s[i];
        cell.classList.toggle('shaded', v === SHADED);
        cell.classList.toggle('dot', v === DOT);
        cell.classList.toggle('clash', v === SHADED && (misfit(i) || (perRegion.get(regions[i]) ?? 0) > 2));
        cell.classList.remove('wrong');
        cell.setAttribute('aria-label', `${cellName(n, i)}: ${t(NAMES[v])}`);
      });
    };

    return mountMarks(ctx, { cells, hint: t('Tap: shade → dot → clear. Drag to add dots.'), render, dragValue: DOT });
  },
};
