import { t } from './i18n';
import { el } from './util';

/**
 * Turns `board` into a square grid of n×n cells in row order and returns them. Each cell has `data-i`, which is
 * how the pointer helpers know it, and the `gridcell` role.
 */
export function gridCells(board: HTMLElement, n: number, label: string): HTMLElement[] {
  board.classList.add('grid-board');
  board.style.setProperty('--n', String(n));
  board.setAttribute('role', 'grid');
  board.setAttribute('aria-label', label);
  return Array.from({ length: n * n }, (_, i) => {
    const cell = el('div', 'cell');
    cell.dataset.i = String(i);
    cell.setAttribute('role', 'gridcell');
    board.append(cell);
    return cell;
  });
}

/** Where a cell of an n-wide grid is, as a screen reader says it: "Row 2, column 3". */
export const cellName = (n: number, i: number): string => t('Row {r}, column {c}', { r: Math.floor(i / n) + 1, c: (i % n) + 1 });

/** Whether lines form closed loops and nothing else, given how many meet at each point: two everywhere or none. */
export const loopsClosed = (degrees: number[]): boolean => degrees.every((d) => d === 0 || d === 2) && degrees.includes(2);

/** Whether each square is in a group of open squares that the closed ones cut off from the largest group. */
export function cutOff(n: number, open: boolean[]): boolean[] {
  const seen = new Set<number>();
  const groups: number[][] = [];
  open.forEach((free, start) => {
    if (!free || seen.has(start)) return;
    seen.add(start);
    const group = [start];
    for (const i of group) {
      for (const j of [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1]) {
        if (!open[j] || seen.has(j)) continue;
        seen.add(j);
        group.push(j);
      }
    }
    groups.push(group);
  });
  const largest = groups.reduce((best, g) => (g.length > best.length ? g : best), [] as number[]);
  const cut = open.map(() => false);
  for (const g of groups) if (g !== largest) for (const i of g) cut[i] = true;
  return cut;
}
