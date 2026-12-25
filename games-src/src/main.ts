// The shared styles come first: each game's own stylesheet, loaded with the game, builds on them.
import './style.css';
import './respiro-theme.css';
import { GameScreen, dailyKey, loadSession, type Saved } from './core/shell';
import { dailyGame, dailyNumber } from './core/daily';
import { openGuide } from './core/guide';
import { applyStatic, onLangChange, t } from './core/i18n';
import { getProgressReport } from './core/progression';
import { load, save } from './core/storage';
import type { GameModule } from './core/types';
import { el, formatTime, variantLabel } from './core/util';
import { GAME_BADGES, GAME_GROUPS, GAMES } from './games/registry';
import { blockEdgeSwipe } from './core/edgeswipe';

blockEdgeSwipe();

const menuScreen = document.querySelector<HTMLElement>('#menu-screen')!;
const list = document.querySelector<HTMLElement>('#game-list')!;
const switcherDialog = document.querySelector<HTMLDialogElement>('#game-switcher')!;
const switcherBtn = document.querySelector<HTMLButtonElement>('#switcher-btn')!;

const THEME_MODE_KEY = 'respiro_theme_mode';
const MENU_THEME_KEY = 'respiro_active_menu';
const VALID_MENUS = new Set(['desayuno', 'matcha', 'cafe-con-leche', 'te-negro']);
const MENU_THEME_COLORS: Record<string, { light: string; dark: string }> = {
  desayuno: { light: '#f8f5fc', dark: '#14101c' },
  matcha: { light: '#f5f8f2', dark: '#0f1712' },
  'cafe-con-leche': { light: '#faf7f2', dark: '#171310' },
  'te-negro': { light: '#f4f6f8', dark: '#0f172a' },
};

function readParentStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeParentStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in private browsing.
  }
}

function initThemeSync() {
  const url = new URL(location.href);
  const urlMenu = url.searchParams.get('menu');
  const urlTheme = url.searchParams.get('theme');

  const storedMenu = urlMenu && VALID_MENUS.has(urlMenu) ? urlMenu : readParentStorage(MENU_THEME_KEY);
  const activeMenu = storedMenu && VALID_MENUS.has(storedMenu) ? storedMenu : 'desayuno';
  document.documentElement.setAttribute('data-menu', activeMenu);
  if (urlMenu && VALID_MENUS.has(urlMenu)) writeParentStorage(MENU_THEME_KEY, activeMenu);

  const storedMode = urlTheme === 'dark' || urlTheme === 'light' ? urlTheme : readParentStorage(THEME_MODE_KEY);
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const isDark = storedMode ? storedMode === 'dark' : prefersDark;
  applyThemeMode(isDark, false);

  if (urlMenu || urlTheme) {
    url.searchParams.delete('menu');
    url.searchParams.delete('theme');
    history.replaceState(history.state, '', url);
  }

  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-theme-btn]')) {
    btn.addEventListener('click', () => {
      const nextDark = !document.documentElement.classList.contains('dark');
      applyThemeMode(nextDark, true);
    });
  }
}

function applyThemeMode(isDark: boolean, persist: boolean) {
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.classList.toggle('light', !isDark);
  if (persist) writeParentStorage(THEME_MODE_KEY, isDark ? 'dark' : 'light');

  const menu = document.documentElement.getAttribute('data-menu') ?? 'desayuno';
  const palette = MENU_THEME_COLORS[menu] ?? MENU_THEME_COLORS.desayuno;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = isDark ? palette.dark : palette.light;

  for (const icon of document.querySelectorAll<HTMLElement>('[data-theme-icon]')) {
    icon.textContent = isDark ? '☀️' : '🌙';
  }
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function currentFullscreenElement(): Element | null {
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function isFullscreenSupported(): boolean {
  const root = document.documentElement as FullscreenEl;
  const doc = document as FullscreenDoc;
  return Boolean(
    (doc.fullscreenEnabled ?? true) && (root.requestFullscreen || root.webkitRequestFullscreen),
  );
}

function syncFullscreenButtons() {
  const active = Boolean(currentFullscreenElement());
  const supported = isFullscreenSupported();
  document.documentElement.classList.toggle('is-fullscreen', active);
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-fullscreen-btn]')) {
    btn.hidden = !supported;
    btn.setAttribute('aria-pressed', String(active));
    const label = active ? 'Salir de pantalla completa' : 'Pantalla completa';
    btn.setAttribute('aria-label', label);
    btn.title = label;
    const icon = btn.querySelector<HTMLElement>('[data-fs-icon]');
    const text = btn.querySelector<HTMLElement>('[data-fs-label]');
    if (icon) icon.textContent = active ? '✕' : '⛶';
    if (text) text.textContent = active ? 'Salir' : 'Pantalla completa';
  }
}

async function toggleFullscreen() {
  const doc = document as FullscreenDoc;
  const root = document.documentElement as FullscreenEl;
  try {
    if (currentFullscreenElement()) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
    } else if (root.requestFullscreen) {
      await root.requestFullscreen();
    } else if (root.webkitRequestFullscreen) {
      await root.webkitRequestFullscreen();
    }
  } catch {
    // Some browsers (e.g. embedded webviews or iPhone Safari) restrict fullscreen requests.
  } finally {
    syncFullscreenButtons();
  }
}

function initFullscreen() {
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-fullscreen-btn]')) {
    btn.addEventListener('click', () => void toggleFullscreen());
  }
  document.addEventListener('fullscreenchange', syncFullscreenButtons);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButtons);
  syncFullscreenButtons();
}

const FAVOURITES_KEY = 'favourites';
const idSet = (key: string) => new Set(load<string[]>(key) ?? []);

const HEART =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.6 13.3a4.9 4.9 0 0 1 0-7 5 5 0 0 1 7 0l.4.4.4-.4a5 5 0 0 1 7 0 4.9 4.9 0 0 1 0 7Z"/></svg>';

function toggleFavourite(id: string) {
  const favourites = idSet(FAVOURITES_KEY);
  if (!favourites.delete(id)) favourites.add(id);
  save(FAVOURITES_KEY, [...favourites]);
  renderMenu();
  list.querySelector<HTMLElement>(`[data-fav="${id}"]`)?.focus();
}

const MAX_CONTINUE = 6;

function openGame(id: string) {
  if (switcherDialog.open) switcherDialog.close();
  history.pushState({ fromMenu: true }, '', `#/${id}`);
  route();
}

function getOngoingMap(): Map<string, Saved> {
  const ongoing = new Map<string, Saved>();
  for (const game of GAMES) {
    const session = loadSession(game);
    if (session && !session.solved && !session.lost && game.hasProgress(session.puzzle, session.state)) {
      ongoing.set(game.id, session);
    }
  }
  return ongoing;
}

function dailyCard(): HTMLElement {
  const day = dailyNumber();
  const game = GAMES.find((g) => g.id === dailyGame(day)) ?? GAMES[0];
  const saved = loadSession(game, dailyKey(game.id));
  const today = saved?.day === day ? saved : null;
  const wrap = el('div', 'daily-wrap');
  const btn = el('button', `daily${today?.solved ? ' done' : ''}`);
  btn.type = 'button';
  const icon = el('span', 'daily-icon');
  icon.innerHTML = game.icon;
  icon.setAttribute('aria-hidden', 'true');
  const text = el('span', 'daily-text');
  const badge = GAME_BADGES[game.id];
  const metaParts = [t(game.title) + (badge ? ` (${badge})` : '') + ` #${day}`, variantLabel(game, game.defaultVariant)].filter(Boolean);
  const dailyTitle = el('span', 'daily-title');
  dailyTitle.innerHTML = 'Reta<em class="enterate-te">té</em>';
  text.append(dailyTitle, el('span', 'daily-meta', metaParts.join(' · ')));
  const state = today?.solved
    ? `✓ ${formatTime(today.elapsed)}`
    : today && game.hasProgress(today.puzzle, today.state)
      ? formatTime(today.elapsed)
      : t('Play');
  btn.append(icon, text, el('span', 'daily-state', state));
  btn.addEventListener('click', () => openGame(`${game.id}/daily`));

  const info = el('button', `daily-info${today?.solved ? ' done' : ''}`, '?');
  info.type = 'button';
  info.setAttribute('aria-label', `Cómo jugar a Retaté (${t(game.title)})`);
  info.title = `Cómo jugar a ${t(game.title)}`;
  info.addEventListener('click', () => openGuide(game.id));

  wrap.append(btn, info);
  return wrap;
}

function gameIcon(game: GameModule, className: string) {
  const icon = el('span', className);
  icon.innerHTML = game.icon;
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function buildCardItem(game: GameModule, ongoing: Map<string, Saved>, favourites: Set<string>): HTMLElement {
  const item = el('div', 'card-item');
  const hasSizePicker = game.id === 'sudoku' && Boolean(game.variantAxes?.length);
  const card = hasSizePicker ? el('div', 'card card-div') : el('button', 'card');
  if (card instanceof HTMLButtonElement) {
    card.type = 'button';
  } else {
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.addEventListener('keydown', (e) => {
      if (e.target === card && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openGame(game.id);
      }
    });
  }
  const titleEl = el('span', 'card-title', t(game.title));
  const badgeText = GAME_BADGES[game.id];
  const blurbEl = el('span', 'card-blurb', t(game.blurb));
  card.append(gameIcon(game, 'card-icon'), titleEl);
  if (hasSizePicker && game.variantAxes) {
    const picks = el('div', 'card-size-picks');
    for (const opt of game.variantAxes[0].options) {
      const sBtn = el('button', 'card-size-btn', opt.label);
      sBtn.type = 'button';
      sBtn.setAttribute('aria-label', `Jugar Sudoku ${opt.label}`);
      sBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openGame(`sudoku/size/${opt.id}`);
      });
      picks.append(sBtn);
    }
    card.append(picks);
  } else {
    if (badgeText) card.append(el('span', 'card-badge', badgeText));
    const prog = getProgressReport(game);
    if (prog.wins > 0 || prog.level > 0) {
      card.append(el('span', 'card-level-pill', `Nv. ${prog.level + 1} · ${variantLabel(game, prog.currentVariant)}`));
    }
  }
  card.append(blurbEl);
  if (ongoing.has(game.id)) {
    card.classList.add('ongoing');
    card.setAttribute('aria-label', `${t(game.title)} (${t('In progress')})`);
  }
  card.addEventListener('click', () => openGame(game.id));

  const info = el('button', 'card-info', '?');
  info.type = 'button';
  info.setAttribute('aria-label', `Cómo jugar a ${t(game.title)}`);
  info.title = `Cómo jugar a ${t(game.title)}`;
  info.addEventListener('click', (e) => {
    e.stopPropagation();
    openGuide(game.id);
  });

  const isFav = favourites.has(game.id);
  const fav = el('button', 'card-fav');
  fav.type = 'button';
  fav.innerHTML = HEART;
  fav.dataset.fav = game.id;
  fav.setAttribute('aria-pressed', String(isFav));
  fav.setAttribute('aria-label', t(isFav ? 'Remove {game} from favourites' : 'Add {game} to favourites', { game: t(game.title) }));
  fav.addEventListener('click', () => toggleFavourite(game.id));
  item.append(card, info, fav);
  return item;
}

function renderMenu() {
  const favourites = idSet(FAVOURITES_KEY);
  const ongoing = getOngoingMap();
  const byId = new Map(GAMES.map((g) => [g.id, g]));

  list.replaceChildren(dailyCard());

  const recent = GAMES.filter((g) => ongoing.has(g.id))
    .sort((a, b) => (ongoing.get(b.id)!.at ?? 0) - (ongoing.get(a.id)!.at ?? 0))
    .slice(0, MAX_CONTINUE);
  if (recent.length) {
    const row = el('div', 'resume-list');
    for (const game of recent) {
      const session = ongoing.get(game.id)!;
      const btn = el('button', 'resume');
      btn.type = 'button';
      const text = el('span', 'resume-text');
      const meta = el('span', 'resume-meta');
      if (game.variants.length > 1) meta.append(el('span', '', variantLabel(game, session.variant)));
      meta.append(el('span', 'resume-time', formatTime(session.elapsed)));
      text.append(el('span', 'resume-title', t(game.title)), meta);
      btn.append(gameIcon(game, 'resume-icon'), text);
      btn.addEventListener('click', () => openGame(game.id));
      row.append(btn);
    }
    const section = el('section', 'menu-section');
    section.append(el('h2', 'menu-heading', t('Continue')), row);
    list.append(section);
  }

  const favGames = GAMES.filter((g) => favourites.has(g.id));
  if (favGames.length) {
    const section = el('section', 'menu-section');
    const grid = el('div', 'cards');
    for (const g of favGames) grid.append(buildCardItem(g, ongoing, favourites));
    section.append(el('h2', 'menu-heading', '❤️ Favoritos'), grid);
    list.append(section);
  }

  for (const group of GAME_GROUPS) {
    const groupGames = group.ids.map((id) => byId.get(id)).filter((g): g is GameModule => Boolean(g));
    if (!groupGames.length) continue;
    const section = el('section', 'menu-section');
    const head = el('div', 'group-head');
    head.append(
      el('h2', 'menu-heading', `${group.emoji} ${group.title}`),
      el('p', 'group-subtitle', group.subtitle),
    );
    const grid = el('div', 'cards');
    for (const g of groupGames) grid.append(buildCardItem(g, ongoing, favourites));
    section.append(head, grid);
    list.append(section);
  }
}

function openSwitcher() {
  const ongoing = getOngoingMap();
  const byId = new Map(GAMES.map((g) => [g.id, g]));
  const activeId = (current ?? '').split('/')[0];

  const header = el('div', 'sheet-head');
  const titleWrap = el('div', '');
  titleWrap.append(el('h2', '', 'Cambiar de juego'));
  const closeBtn = el('button', 'icon-circle', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Cerrar selector');
  closeBtn.addEventListener('click', () => switcherDialog.close());
  header.append(titleWrap, closeBtn);

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'switcher-search';
  search.placeholder = 'Buscar juego (ej. sudoku, reinas, sendero…)';
  search.setAttribute('aria-label', 'Buscar juego');

  const body = el('div', 'switcher-body');

  const renderList = (query: string) => {
    const q = query.trim().toLowerCase();
    body.replaceChildren();
    let shown = 0;

    for (const group of GAME_GROUPS) {
      const groupGames = group.ids
        .map((id) => byId.get(id))
        .filter((g): g is GameModule => {
          if (!g) return false;
          if (!q) return true;
          const badge = (GAME_BADGES[g.id] ?? '').toLowerCase();
          return (
            t(g.title).toLowerCase().includes(q) ||
            g.title.toLowerCase().includes(q) ||
            g.id.toLowerCase().includes(q) ||
            badge.includes(q) ||
            t(g.blurb).toLowerCase().includes(q)
          );
        });
      if (!groupGames.length) continue;
      shown += groupGames.length;
      body.append(el('h3', 'switcher-group-title', `${group.emoji} ${group.title}`));
      const grid = el('div', 'switcher-grid');
      for (const g of groupGames) {
        const isCurrent = g.id === activeId;
        const btn = el('button', `switcher-item${isCurrent ? ' is-active' : ''}${ongoing.has(g.id) ? ' is-ongoing' : ''}`);
        btn.type = 'button';
        const txt = el('span', 'switcher-item-text');
        txt.append(el('span', 'switcher-item-title', t(g.title)));
        const badge = GAME_BADGES[g.id];
        if (badge) txt.append(el('span', 'switcher-item-badge', badge));
        btn.append(gameIcon(g, 'switcher-item-icon'), txt);
        if (isCurrent) btn.setAttribute('aria-current', 'true');
        btn.addEventListener('click', () => {
          if (isCurrent) {
            switcherDialog.close();
          } else {
            history.replaceState({ fromMenu: true }, '', `#/${g.id}`);
            switcherDialog.close();
            route();
          }
        });
        grid.append(btn);
      }
      body.append(grid);
    }

    if (!shown) {
      body.append(el('p', 'switcher-empty', 'No hay juegos que coincidan con esa búsqueda.'));
    }
  };

  search.addEventListener('input', () => renderList(search.value));
  renderList('');

  const backToMenu = el('button', 'wide switcher-menu-btn', 'Ver menú principal');
  backToMenu.type = 'button';
  backToMenu.addEventListener('click', () => {
    switcherDialog.close();
    if (history.state?.fromMenu) history.back();
    else location.replace('#/');
  });

  const backToMag = document.createElement('a');
  backToMag.href = '../';
  backToMag.className = 'switcher-mag-link';
  backToMag.textContent = '← Volver a Respiro a la carta';

  const footer = el('div', 'switcher-footer');
  footer.append(backToMenu, backToMag);

  switcherDialog.replaceChildren(header, search, body, footer);
  switcherDialog.showModal();
}

switcherBtn.addEventListener('click', openSwitcher);

const screen = new GameScreen(() => {
  if (history.state?.fromMenu) history.back();
  else location.replace('#/');
});

let current: string | null = null;

function route() {
  const [id, mode, arg] = location.hash.replace(/^#\/?/, '').split('/');
  if (id === 'daily' || (mode === 'daily' && id !== dailyGame())) {
    history.replaceState(history.state, '', `#/${dailyGame()}/daily`);
    return route();
  }
  const game = GAMES.find((g) => g.id === id);
  const daily = mode === 'daily';
  const requestedSize = mode === 'size' && arg ? arg : undefined;
  const page = game ? `${game.id}${daily ? '/daily' : requestedSize ? `/size/${requestedSize}` : ''}` : '';
  if (page === current) return;
  current = page;
  if (game) {
    menuScreen.hidden = true;
    screen.open(game, daily, requestedSize);
  } else {
    screen.close();
    document.title = 'Pasatémpo · Respiro a la carta';
    renderMenu();
    menuScreen.hidden = false;
  }
}

window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);

document.querySelector('#rules-btn')!.addEventListener('click', () => openGuide());

for (const sheet of document.querySelectorAll<HTMLDialogElement>('dialog.sheet')) {
  let pressedOutside = false;
  sheet.addEventListener('pointerdown', (e) => (pressedOutside = e.target === sheet));
  sheet.addEventListener('click', (e) => {
    if (pressedOutside && e.target === sheet) sheet.close();
  });
}

onLangChange(() => {
  if (!menuScreen.hidden) {
    document.title = 'Pasatémpo · Respiro a la carta';
    renderMenu();
  }
});

// Block double-tap and pinch zoom on iOS Safari.
let lastTouchEnd = 0;
document.addEventListener(
  'touchend',
  (e) => {
    const now = Date.now();
    if (now - lastTouchEnd < 350) {
      e.preventDefault();
      const btn = (e.target as Element | null)?.closest?.('button');
      const touch = e.changedTouches[0];
      const r = btn?.getBoundingClientRect();
      const inside =
        r && touch && touch.clientX >= r.left && touch.clientX <= r.right && touch.clientY >= r.top && touch.clientY <= r.bottom;
      if (btn && inside && !btn.disabled) btn.click();
    }
    lastTouchEnd = now;
  },
  { passive: false },
);
document.addEventListener('gesturestart', (e) => e.preventDefault());

document.addEventListener(
  'touchstart',
  (e) => {
    if (e.cancelable && e.target instanceof Element && e.target.closest('.board')) e.preventDefault();
  },
  { passive: false },
);

initThemeSync();
initFullscreen();
applyStatic();
route();
