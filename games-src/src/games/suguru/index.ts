import { cellName } from '../../core/board';
import { sizeAxes } from '../../core/difficulty';
import { t } from '../../core/i18n';
import { mountPad, newPadState, padFull, padMistakes, padProgress, padSolved, padValidSave, type PadState } from '../../core/numpad';
import { REGION_HUES, regionWalls, tintRegions } from '../../core/regions';
import type { GameModule } from '../../core/types';
import { el } from '../../core/util';
import { DEFAULT_VARIANT, peersOf, regionCells, SIZES, VARIANTS, type SuguruPuzzle } from './logic';
import './style.css';

export const suguru: GameModule<SuguruPuzzle, PadState> = {
  id: 'suguru',
  title: 'Suguru',
  blurb: 'Number each region from 1 up; equal numbers never touch.',
  aka: ['Tectonic'],
  icon: `<svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.700 2v8.700h8.700v8.700h8.600M2 19.400h8.700v8.600M10.700 10.700v8.700" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/><g fill="currentColor" font-family="system-ui,sans-serif" font-weight="700" font-size="7.500" text-anchor="middle"><text x="6.300" y="9">1</text><text x="15" y="17.700">3</text><text x="23.700" y="9">2</text><text x="6.300" y="26.400">2</text><text x="23.700" y="26.400">1</text></g></svg>`,
  variants: VARIANTS,
  defaultVariant: DEFAULT_VARIANT,
  variantAxes: sizeAxes(SIZES),
  newState: (p) => newPadState(p.givens),
  isSolved: (p, s) => padSolved(p.solution, s),
  looksDone: (p, s) => padFull(p.solution, s),
  mistakes: (p, s) => padMistakes(p.givens, p.solution, s),
  hasProgress: (p, s) => padProgress(p.givens, s),
  isValidSave: (p, s) => padValidSave(p.size * p.size, s),

  mount(ctx) {
    const p = ctx.puzzle;
    const n = p.size;
    const { board } = ctx;
    board.classList.add('num-board', 'grid-board');
    board.style.setProperty('--n', String(n));
    board.setAttribute('role', 'grid');
    board.setAttribute('aria-label', t('Suguru board'));
    const groups = regionCells(p.regions);
    const tint = tintRegions(n, p.regions);
    const cells = p.regions.map((g, i) => {
      const cell = el('div', 'cell');
      cell.dataset.i = String(i);
      cell.setAttribute('role', 'gridcell');
      cell.style.setProperty('--tint', `color-mix(in srgb, hsl(${REGION_HUES[tint[i]]} 75% 55%) 16%, var(--surface))`);
      const where = cellName(n, i);
      cell.setAttribute('aria-label', `${where}, ${t('region of {n}', { n: groups[g].length })}`);
      board.append(cell);
      return cell;
    });
    board.append(regionWalls(n, p.regions));
    ctx.fit(n, n);
    return mountPad({
      ctx,
      cells,
      max: Math.max(...groups.map((g) => g.length)),
      locked: (i) => p.givens[i] !== 0,
      peers: peersOf(n, p.regions),
      limit: (i) => groups[p.regions[i]].length,
      // A number too big for its region is as wrong as a repeated one.
      onChange: () => {
        ctx.state.values.forEach((v, i) => v > groups[p.regions[i]].length && cells[i].classList.add('clash'));
      },
    });
  },
};
