// The game's web pages: one per game and language, with its rules as plain HTML, for search engines and link
// previews. The app itself has a single address (the games are behind `#/<game>`), so without these a search
// finds only the menu. `scripts/pages.mjs` writes them into dist/ after the build; see CONTRIBUTING.md.
//
// It runs in Node with a stand-in DOM, so that the rules' example drawings are drawn by the app's own code.

import { DAILY_GAMES } from '../core/daily';
import { renderExample } from '../core/example';
import { ES } from '../core/es';
import { guideFor, type Example } from '../core/guides';
import type { Lang } from '../core/i18n';
import type { GameModule } from '../core/types';
import { GAMES } from '../games/registry';
import { DAILY_DIR, PAGES_DIR } from './dirs';

/** Where the live site is: canonical addresses, the sitemap and link previews always point there. */
export const SITE = 'https://acroca.com/pwagames/';


/** What the build gives every page: the app's stylesheet and the usage-count script tag. */
export interface Assets {
  css: string;
  analytics: string;
}

export interface Page {
  /** Path under dist/. */
  file: string;
  content: string;
}

const TEXT = {
  appName: { en: 'Logic Puzzles', es: 'Puzzles de lógica' },
  titleTail: { en: 'Free Online Logic Puzzle', es: 'Puzzle de lógica online gratis' },
  description: {
    en: 'Play free in your browser: endless puzzles, each solvable by logic alone. No ads, no sign-up, works offline.',
    es: 'Juega gratis en el navegador: puzzles infinitos, todos resolubles solo con lógica. Sin anuncios ni registro, funciona sin conexión.',
  },
  aka: { en: 'Also known as', es: 'También conocido como' },
  play: { en: 'Play {game}', es: 'Jugar a {game}' },
  puzzles: { en: 'The puzzles', es: 'Los puzzles' },
  fair: {
    en: 'Every puzzle is new, made on the spot, and has exactly one solution that you can reach by logic alone, without guessing.',
    es: 'Cada puzzle es nuevo, se crea al momento y tiene una única solución a la que se llega solo con lógica, sin adivinar.',
  },
  more: { en: 'More logic puzzles', es: 'Más puzzles de lógica' },
  all: { en: 'All {n} puzzles', es: 'Los {n} puzzles' },
  indexTitle: { en: '{n} Free Logic Puzzles: Rules and How to Play', es: '{n} puzzles de lógica gratis: reglas y cómo jugar' },
  indexLead: {
    en: '{n} logic puzzles in one free app for your phone or computer. No ads, no accounts, and it works offline. Pick a game to learn its rules.',
    es: '{n} puzzles de lógica en una app gratuita para el móvil o el ordenador. Sin anuncios ni cuentas, y funciona sin conexión. Elige un juego para ver sus reglas.',
  },
  openApp: { en: 'Open the app', es: 'Abrir la app' },
  dailyTitle: { en: 'Daily challenge', es: 'Reto diario' },
  dailyText: {
    en: 'Every day a different game, and the same puzzle for everyone. Solve it, share your time and compare it with your friends.',
    es: 'Cada día un juego distinto, y el mismo puzzle para todo el mundo. Resuélvelo, comparte tu tiempo y compáralo con el de tus amigos.',
  },
  dailyPlay: { en: 'Play today’s challenge', es: 'Jugar el reto de hoy' },
  dailyLinkTitle: { en: 'Can you beat me at today’s puzzle?', es: '¿Me ganas en el puzzle de hoy?' },
  footer: {
    en: 'Free, no ads and no account. Install it on your phone and it works offline.',
    es: 'Gratis, sin anuncios y sin cuenta. Instálala en el móvil y funciona sin conexión.',
  },
  code: { en: 'Open source on GitHub', es: 'Código abierto en GitHub' },
  otherLang: { en: 'Español', es: 'English' },
} satisfies Record<string, Record<Lang, string>>;

const OTHER: Record<Lang, Lang> = { en: 'es', es: 'en' };

const tr = (lang: Lang, text: string) => (lang === 'es' ? (ES[text] ?? text) : text);
const fill = (text: string, params: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k]));

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESCAPES[c]);

/** The game's name in a language. */
const nameOf = (game: GameModule, lang: Lang) => tr(lang, game.title);

/** Its other names: in Spanish the English one comes first, as many search for that. */
function otherNames(game: GameModule, lang: Lang): string[] {
  const names = [...(lang === 'es' && nameOf(game, 'es') !== game.title ? [game.title] : []), ...(game.aka ?? [])];
  return [...new Set(names)];
}

const pagePath = (lang: Lang, game?: GameModule) => PAGES_DIR[lang] + (game ? `${game.id}/` : '');

/** The way from a page's folder back to the root of the app. */
const toRoot = (path: string) => '../'.repeat(path.split('/').filter(Boolean).length);

/** The sizes and levels on offer, one line per choice (as in "7×7, 8×8, 9×9, 10×10"). */
function variantLines(game: GameModule, lang: Lang): string[] {
  if (!game.variantAxes) return game.variants.length > 1 ? [game.variants.map((v) => tr(lang, v.label)).join(', ')] : [];
  return game.variantAxes
    .filter((axis) => axis.options.length > 1)
    .map((axis) => `${tr(lang, axis.label)}: ${axis.options.map((o) => tr(lang, o.label)).join(', ')}`);
}

function exampleHtml(e: Example): string {
  const verdict = e.mark ? `<span class="ex-verdict">${e.mark === 'ok' ? '✓ ' : '✕ '}</span>` : '';
  return `<figure class="example${e.mark ? ` ${e.mark}` : ''}">${renderExample(e).outerHTML}<figcaption>${verdict}${esc(e.caption)}</figcaption></figure>`;
}

const section = (title: string, body: string) => `<section class="guide-section"><h2>${esc(title)}</h2>${body}</section>`;
const list = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
const icon = (game: GameModule) => `<span class="page-icon" aria-hidden="true">${game.icon}</span>`;

/** The links to every other game, with its icon. */
function gameLinks(lang: Lang, from: string, except?: GameModule): string {
  const items = GAMES.filter((g) => g !== except).map(
    (g) => `<li><a href="${toRoot(from)}${pagePath(lang, g)}">${icon(g)}<span><strong>${esc(nameOf(g, lang))}</strong><small>${esc(tr(lang, g.blurb))}</small></span></a></li>`,
  );
  return `<ul class="page-games">${items.join('')}</ul>`;
}

/** Styles of the pages, on top of the app's: the app locks its page in place, these scroll. */
const PAGE_CSS = `
html, body { height: auto; overflow: visible; overscroll-behavior: auto; }
body { position: static; user-select: text; -webkit-user-select: text; -webkit-touch-callout: default; line-height: 1.5; }
.page-bar { background: var(--bar); color: var(--bar-fg); padding: calc(0.7rem + var(--safe-top)) 1rem 0.7rem; }
.page-bar nav { max-width: 42rem; margin: 0 auto; display: flex; justify-content: space-between; gap: 1rem; }
.page-bar a { color: inherit; text-decoration: none; font-weight: 600; }
.page { max-width: 42rem; margin: 0 auto; padding: 1.5rem 1rem 2rem; }
.page-head { display: flex; align-items: center; gap: 1rem; }
.page-head h1 { margin: 0; font-size: 2rem; line-height: 1.15; }
.page-aka { margin: 0.2rem 0 0; color: var(--muted); }
.page-icon { display: inline-grid; place-items: center; flex: none; width: 4rem; height: 4rem; border-radius: 1rem; background: var(--surface); border: 1px solid var(--line); }
.page-icon svg { width: 70%; height: 70%; }
.page-lead { font-size: 1.15rem; margin: 1.2rem 0; }
.page-daily { margin: 1.2rem 0; padding: 1rem 1.1rem; border-radius: 0.85rem; background: var(--surface); border: 1px solid var(--accent); }
.page-daily h2 { margin: 0 0 0.3rem; font-size: 1.15rem; }
.page-daily p { margin: 0 0 0.8rem; }
.page-play { display: inline-block; padding: 0.8rem 1.4rem; border-radius: 0.75rem; background: var(--accent); color: var(--accent-fg); font-weight: 700; text-decoration: none; font-size: 1.1rem; }
.page .guide-section { margin-top: 2rem; }
.page .guide-section h2 { margin: 0 0 0.5rem; font-size: 0.85rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--muted); }
.page .example { max-width: 26rem; }
.page-games { list-style: none; padding: 0 !important; display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 0.6rem; }
.page-games li + li { margin-top: 0 !important; }
.page-games a { display: flex; align-items: center; gap: 0.75rem; padding: 0.6rem; border-radius: 0.75rem; background: var(--surface); border: 1px solid var(--line); color: inherit; text-decoration: none; height: 100%; }
.page-games .page-icon { width: 2.75rem; height: 2.75rem; border-radius: 0.6rem; border: 0; background: var(--bg); }
.page-games span:last-child { display: flex; flex-direction: column; }
.page-games small { color: var(--muted); line-height: 1.3; }
.page-foot { max-width: 42rem; margin: 0 auto; padding: 1rem 1rem calc(2rem + var(--safe-bottom)); color: var(--muted); font-size: 0.9rem; }
.page-foot a { color: inherit; }
`;

interface Shell {
  lang: Lang;
  path: string;
  /** The same page in the other language. */
  otherPath: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  /** Structured data for search engines. */
  data?: object;
  /** Where the page sends the visitor straight away: link previews still see it, search engines leave it out. */
  redirect?: string;
  body: string;
}

function html(s: Shell, assets: Assets): string {
  const root = toRoot(s.path);
  const url = SITE + s.path;
  const alternates = [
    [s.lang, s.path],
    [OTHER[s.lang], s.otherPath],
    ['x-default', s.lang === 'en' ? s.path : s.otherPath],
  ]
    .map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${p}" />`)
    .join('\n    ');
  return `<!doctype html>
<html lang="${s.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(s.title)}</title>
    <meta name="description" content="${esc(s.description)}" />
    <link rel="canonical" href="${url}" />
    ${alternates}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(TEXT.appName[s.lang])}" />
    <meta property="og:locale" content="${s.lang === 'es' ? 'es_ES' : 'en_US'}" />
    <meta property="og:title" content="${esc(s.title)}" />
    <meta property="og:description" content="${esc(s.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${s.image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(s.imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#0f172a" />
    <link rel="icon" href="${root}favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="${root}apple-touch-icon.png" />
    <link rel="stylesheet" href="${assets.css}" />
    <style>${PAGE_CSS.trim()}</style>
    ${s.data ? `<script type="application/ld+json">${JSON.stringify(s.data).replace(/</g, '\\u003c')}</script>` : ''}
    ${s.redirect ? `<meta name="robots" content="noindex" />\n    <script>location.replace(${JSON.stringify(s.redirect)})</script>` : ''}
  </head>
  <body>
    <header class="page-bar">
      <nav>
        <a href="${root}${s.lang === 'es' ? '?lang=es' : ''}">${esc(TEXT.appName[s.lang])}</a>
        <a href="${root}${s.otherPath}" hreflang="${OTHER[s.lang]}" lang="${OTHER[s.lang]}">${TEXT.otherLang[s.lang]}</a>
      </nav>
    </header>
    <main class="page">
${s.body}
    </main>
    <footer class="page-foot">
      <p>${esc(TEXT.footer[s.lang])} <a href="https://github.com/acroca/pwagames">${esc(TEXT.code[s.lang])}</a>.</p>
    </footer>
    ${assets.analytics}
  </body>
</html>
`;
}

/** The daily challenge, with a button to today's puzzle, whichever game it is. */
function dailyBox(lang: Lang, from: string): string {
  const href = `${toRoot(from)}${lang === 'es' ? '?lang=es' : ''}#/daily`;
  return `<section id="daily" class="page-daily"><h2>🧩 ${esc(TEXT.dailyTitle[lang])}</h2><p>${esc(TEXT.dailyText[lang])}</p><a class="page-play" href="${href}">▶ ${esc(TEXT.dailyPlay[lang])}</a></section>`;
}

function gamePage(game: GameModule, lang: Lang, assets: Assets): Page {
  const guide = guideFor(game.id, lang);
  if (!guide) throw new Error(`${game.id} has no guide.ts`);
  const path = pagePath(lang, game);
  const name = nameOf(game, lang);
  const others = otherNames(game, lang);
  const fullName = others.length ? `${name} (${others.join(', ')})` : name;
  const blurb = tr(lang, game.blurb);
  const play = `${toRoot(path)}${lang === 'es' ? '?lang=es' : ''}#/${game.id}`;
  const variants = variantLines(game, lang);
  const t = (text: string) => tr(lang, text);

  const body = [
    `<div class="page-head">${icon(game)}<div><h1>${esc(name)}</h1>${others.length ? `<p class="page-aka">${TEXT.aka[lang]} ${esc(others.join(', '))}</p>` : ''}</div></div>`,
    `<p class="page-lead">${esc(blurb)}</p>`,
    `<a class="page-play" href="${play}">▶ ${esc(fill(TEXT.play[lang], { game: name }))}</a>`,
    // The daily challenge's shared results link here: a friend who doesn't know the game finds its rules, and today's puzzle.
    DAILY_GAMES.has(game.id) ? dailyBox(lang, path) : '',
    section(t('Goal'), `<p>${esc(guide.goal)}</p>`),
    section(t('Rules of the game'), list(guide.rules)),
    section(t(guide.examples.length > 1 ? 'Examples' : 'Example'), guide.examples.map(exampleHtml).join('')),
    section(t('Controls'), list(guide.controls)),
    section(t('Tips'), list(guide.tips)),
    section(TEXT.puzzles[lang], list([...variants, TEXT.fair[lang]])),
    `<p><a class="page-play" href="${play}">▶ ${esc(fill(TEXT.play[lang], { game: name }))}</a></p>`,
    section(TEXT.more[lang], gameLinks(lang, path, game)),
  ].join('\n');

  const url = SITE + path;
  return {
    file: `${path}index.html`,
    content: html(
      {
        lang,
        path,
        otherPath: pagePath(OTHER[lang], game),
        title: `${fullName} – ${TEXT.titleTail[lang]}`,
        description: `${blurb} ${TEXT.description[lang]}`,
        image: `${SITE}og/${game.id}.png`,
        imageAlt: fullName,
        data: {
          '@context': 'https://schema.org',
          '@type': 'VideoGame',
          name: fullName,
          alternateName: others,
          url,
          description: blurb,
          genre: lang === 'es' ? 'Puzzle de lógica' : 'Logic puzzle',
          gamePlatform: 'Web browser',
          applicationCategory: 'GameApplication',
          operatingSystem: 'Any',
          inLanguage: lang,
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
          image: `${SITE}og/${game.id}.png`,
          isPartOf: { '@type': 'WebApplication', name: TEXT.appName[lang], url: SITE },
        },
        body,
      },
      assets,
    ),
  };
}

function indexPage(lang: Lang, assets: Assets): Page {
  const path = pagePath(lang);
  const n = GAMES.length;
  const lead = fill(TEXT.indexLead[lang], { n });
  const body = [
    `<h1>${esc(fill(TEXT.indexTitle[lang], { n }))}</h1>`,
    `<p class="page-lead">${esc(lead)}</p>`,
    `<a class="page-play" href="${toRoot(path)}${lang === 'es' ? '?lang=es' : ''}">▶ ${esc(TEXT.openApp[lang])}</a>`,
    dailyBox(lang, path),
    section(fill(TEXT.all[lang], { n }), gameLinks(lang, path)),
  ].join('\n');
  return {
    file: `${path}index.html`,
    content: html(
      {
        lang,
        path,
        otherPath: pagePath(OTHER[lang]),
        title: `${fill(TEXT.indexTitle[lang], { n })} – ${TEXT.appName[lang]}`,
        description: lead,
        image: `${SITE}og.png`,
        imageAlt: TEXT.appName[lang],
        data: {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: TEXT.appName[lang],
          url: SITE,
          description: lead,
          applicationCategory: 'GameApplication',
          operatingSystem: 'Any',
          inLanguage: lang,
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
        },
        body,
      },
      assets,
    ),
  };
}

function sitemap(paths: string[]): Page {
  const urls = ['', ...paths].map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n');
  return {
    file: 'sitemap.xml',
    content: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  };
}

/**
 * The link of a shared daily result: its preview names the challenge and dares the friend, and the page itself
 * goes straight on to today's puzzle, whichever game it is. Without scripts it shows a button to it.
 */
function dailyPage(lang: Lang, assets: Assets): Page {
  const path = DAILY_DIR[lang];
  const href = `${toRoot(path)}${lang === 'es' ? '?lang=es' : ''}#/daily`;
  return {
    file: `${path}index.html`,
    content: html(
      {
        lang,
        path,
        otherPath: DAILY_DIR[OTHER[lang]],
        title: `🧩 ${TEXT.dailyLinkTitle[lang]}`,
        description: TEXT.dailyText[lang],
        // Made by `npm run og`.
        image: `${SITE}og/daily-${lang}.png`,
        imageAlt: TEXT.dailyTitle[lang],
        redirect: href,
        body: `<h1>${esc(TEXT.dailyLinkTitle[lang])}</h1>\n${dailyBox(lang, path)}`,
      },
      assets,
    ),
  };
}

/** Every page, and the sitemap that lists them. */
export function buildPages(assets: Assets): Page[] {
  const pages: Page[] = [];
  for (const lang of ['en', 'es'] as const) {
    pages.push(indexPage(lang, assets));
    for (const game of GAMES) pages.push(gamePage(game, lang, assets));
  }
  pages.push(sitemap(pages.map((p) => p.file.replace(/index\.html$/, ''))));
  // Not in the sitemap: they only send visitors on.
  for (const lang of ['en', 'es'] as const) pages.push(dailyPage(lang, assets));
  return pages;
}
