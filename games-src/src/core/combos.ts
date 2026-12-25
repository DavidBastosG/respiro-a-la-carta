import { t } from './i18n';
import { el } from './util';

/**
 * One line of digit sets for a sum ("10 in 2: 1+9, 2+8…"), for the panel under the board in Kakuro and Killer
 * Sudoku. The sets that can't hold every digit in `placed` come last, crossed out.
 */
export function comboRow(opts: { arrow?: string; sum: number; length: number; sets: number[][]; placed: number[] }): HTMLElement {
  const { arrow, sum, length, sets, placed } = opts;
  const row = el('div', 'combo-row');
  row.append(el('span', 'combo-head', `${arrow ? `${arrow} ` : ''}${t('{sum} in {n}', { sum, n: length })}:`));
  const list = el('span', 'combo-list');
  const fits = (set: number[]) => placed.every((d) => set.includes(d));
  for (const set of sets.filter(fits)) list.append(el('span', 'combo', set.join('+')));
  for (const set of sets.filter((s) => !fits(s))) list.append(el('span', 'combo out', set.join('+')));
  row.append(list);
  return row;
}

/** Puts the lines in the panel. One too long for the screen scrolls, and fades out at the side where there is more. */
export function showCombos(panel: HTMLElement, rows: HTMLElement[]) {
  panel.replaceChildren(...rows);
  for (const row of rows) {
    const list = row.querySelector<HTMLElement>('.combo-list')!;
    const more = () => {
      list.classList.toggle('more-left', list.scrollLeft > 1);
      list.classList.toggle('more-right', list.scrollLeft + list.clientWidth < list.scrollWidth - 1);
    };
    list.addEventListener('scroll', more, { passive: true });
    more();
  }
}
