import { renderExample as drawExample } from './example';
import { guideFor, type Example } from './guides';
import { lang, onLangChange, t } from './i18n';
import { load, save } from './storage';
import { el } from './util';
import { GAMES } from '../games/registry';
import { GAME_BADGES } from '../games/registry';

const dialog = () => document.querySelector<HTMLDialogElement>('#guide')!;

const guideSkipKey = (id: string) => `guide-skip:${id}`;

export function shouldAutoShowGuide(id: string): boolean {
  return !load<boolean>(guideSkipKey(id));
}

function renderExample(e: Example): HTMLElement {
  const box = el('figure', e.mark ? `example ${e.mark}` : 'example');
  const caption = el('figcaption');
  if (e.mark) caption.append(el('span', 'ex-verdict', e.mark === 'ok' ? '✓ ' : '✕ '));
  caption.append(e.caption);
  box.append(drawExample(e), caption);
  return box;
}

function section(title: string, node: HTMLElement): HTMLElement {
  const wrap = el('section', 'guide-section');
  wrap.append(el('h3', '', title), node);
  return wrap;
}

function list(items: string[]): HTMLElement {
  const ul = el('ul');
  items.forEach((i) => ul.append(el('li', '', i)));
  return ul;
}

let shownGame: string | null = null;
let cameFromList = false;
let isIntroMode = false;

function gameIcon(svg: string): HTMLElement {
  const icon = el('span', 'guide-icon');
  icon.innerHTML = svg;
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function render() {
  const head = el('header', 'sheet-head');
  const body = el('div', 'sheet-body guide');
  const game = GAMES.find((g) => g.id === shownGame);
  const guide = game ? guideFor(game.id, lang()) : null;

  if (game && guide) {
    if (cameFromList) {
      const back = el('button', 'sheet-nav', '‹');
      back.type = 'button';
      back.setAttribute('aria-label', t('All rules'));
      back.addEventListener('click', () => open(null));
      head.append(back);
    }
    const titleBox = el('div', 'guide-head-title');
    titleBox.append(el('h2', '', t(game.title)));
    const badge = GAME_BADGES[game.id];
    if (badge) titleBox.append(el('span', 'guide-head-badge', badge));
    head.append(gameIcon(game.icon), titleBox);

    if (isIntroMode) {
      const banner = el(
        'p',
        'guide-welcome',
        'Antes de empezar: aquí tienes las reglas, ejemplos visuales y controles para jugar sin dudas.',
      );
      body.append(banner);
    }

    body.append(section(t('Goal'), el('p', '', guide.goal)));
    body.append(section(t('Rules of the game'), list(guide.rules)));
    if (guide.examples.length) {
      const examples = el('div');
      guide.examples.forEach((e) => examples.append(renderExample(e)));
      body.append(section(t(guide.examples.length > 1 ? 'Examples' : 'Example'), examples));
    }
    body.append(section(t('Controls'), list(guide.controls)));
    if (guide.tips.length) {
      body.append(section(t('Tips'), list(guide.tips)));
    }

    if (isIntroMode) {
      const footer = el('div', 'guide-intro-footer');
      const skipLabel = el('label', 'guide-skip-label');
      const skipCheck = document.createElement('input');
      skipCheck.type = 'checkbox';
      skipCheck.checked = !shouldAutoShowGuide(game.id);
      skipCheck.addEventListener('change', () => {
        save(guideSkipKey(game.id), skipCheck.checked);
      });
      skipLabel.append(skipCheck, el('span', '', 'No volver a abrir esta guía al iniciar este juego'));

      const startBtn = el('button', 'primary wide guide-start-btn', '¡Empezar a jugar!');
      startBtn.type = 'button';
      startBtn.addEventListener('click', () => dialog().close());

      footer.append(skipLabel, startBtn);
      body.append(footer);
    } else if (!cameFromList) {
      const all = el('button', 'wide', t('All rules'));
      all.type = 'button';
      all.addEventListener('click', () => open(null));
      body.append(all);
    }
  } else {
    head.append(el('h2', '', t('Rules & how to play')));
    body.append(el('p', 'guide-intro', t('Choose a game to learn how to play it.')));
    const cards = el('div', 'guide-list');
    for (const g of GAMES) {
      const btn = el('button', 'guide-item');
      btn.type = 'button';
      const text = el('span', 'guide-item-text');
      text.append(el('strong', '', t(g.title)), el('small', '', t(g.blurb)));
      btn.append(gameIcon(g.icon), text, el('span', 'chev', '›'));
      btn.addEventListener('click', () => open(g.id, true));
      cards.append(btn);
    }
    body.append(cards);
  }

  const close = el('button', 'sheet-nav sheet-close', '✕');
  close.type = 'button';
  close.setAttribute('aria-label', t('Close'));
  close.addEventListener('click', () => dialog().close());
  head.append(close);
  dialog().replaceChildren(head, body);
}

function open(id: string | null, fromList = false, intro = false) {
  shownGame = id;
  cameFromList = fromList;
  isIntroMode = intro;
  render();
  if (!dialog().open) dialog().showModal();
}

/** Opens the rules dialog, on a specific game or on the list of all games. */
export const openGuide = (id?: string, opts?: { intro?: boolean }) =>
  open(id ?? null, false, Boolean(id && opts?.intro));

onLangChange(() => {
  if (dialog().open) render();
});
