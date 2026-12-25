import { CHANGES, latestChange } from './changelog';
import { lang, onLangChange, t } from './i18n';
import { bestTimes, sessionKey } from './shell';
import { load, save } from './storage';
import { el } from './util';
import { GAMES } from '../games/registry';

/** The build that is running, set by vite.config.ts. */
declare const __APP_VERSION__: string;

/** The date of the newest change the player has been shown. */
const SEEN_KEY = 'news-seen';

const dialog = () => document.querySelector<HTMLDialogElement>('#news')!;

/**
 * Whether there are changes the player has not opened the list for. Someone new has nothing
 * to catch up on; someone who was already playing before this list existed does.
 */
function hasUnseen(): boolean {
  let seen = load<string>(SEEN_KEY);
  if (seen === null) {
    const played = Object.keys(bestTimes()).length > 0 || GAMES.some((g) => load(sessionKey(g.id)) !== null);
    seen = played ? '' : latestChange();
    save(SEEN_KEY, seen);
  }
  return latestChange() > seen;
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function render() {
  const head = el('header', 'sheet-head');
  head.append(el('h2', '', t('What’s new')));
  const close = el('button', 'sheet-nav sheet-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', t('Close'));
  close.addEventListener('click', () => dialog().close());
  head.append(close);

  const body = el('div', 'sheet-body guide');
  let items: HTMLElement | null = null;
  let shown = '';
  for (const change of CHANGES) {
    if (change.date !== shown || !items) {
      shown = change.date;
      items = el('ul');
      const day = el('section', 'guide-section');
      day.append(el('h3', '', formatDate(change.date)), items);
      body.append(day);
    }
    items.append(el('li', '', change[lang()]));
  }
  body.append(el('p', 'news-version', t('Version {version}', { version: __APP_VERSION__ })));
  dialog().replaceChildren(head, body);
}

/** Wires up the menu's "What's new" link, with a dot on it while there are unseen changes. */
export function initNews() {
  const btn = document.querySelector<HTMLButtonElement>('#news-btn')!;
  const dot = document.querySelector<HTMLElement>('#news-dot')!;
  dot.hidden = !hasUnseen();
  btn.addEventListener('click', () => {
    save(SEEN_KEY, latestChange());
    dot.hidden = true;
    render();
    dialog().showModal();
  });
  onLangChange(() => {
    if (dialog().open) render();
  });
}
