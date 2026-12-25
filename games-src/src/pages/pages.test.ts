// @vitest-environment happy-dom
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAMES } from '../games/registry';
import { PAGES_DIR } from './dirs';
import { SITE, buildPages } from './pages';

const pages = buildPages({ css: '/assets/app.css', analytics: '' });
const page = (file: string) => pages.find((p) => p.file === file)?.content ?? '';

describe('web pages', () => {
  it('has one per game and language, and an index per language', () => {
    for (const dir of Object.values(PAGES_DIR)) {
      expect(page(`${dir}index.html`)).toContain('<h1>');
      for (const game of GAMES) expect(page(`${dir}${game.id}/index.html`), `${dir}${game.id}`).toContain('<h1>');
    }
  });

  it('draws the examples and links to the game in the app', () => {
    const queens = page('games/queens/index.html');
    expect(queens).toContain('<title>Queens (Star Battle) – Free Online Logic Puzzle</title>');
    expect(queens).toContain('href="../../#/queens"');
    expect(queens).toContain('class="ex-svg');
    expect(page('es/juegos/queens/index.html')).toContain('href="../../../?lang=es#/queens"');
    // The daily challenge's results link to its game's page, which leads to today's puzzle.
    expect(queens).toContain('href="../../#/daily"');
    expect(page('es/juegos/sudoku/index.html')).toContain('href="../../../?lang=es#/daily"');
    expect(page('games/minesweeper/index.html')).not.toContain('#/daily"');
    expect(page('es/juegos/queens/index.html')).toContain('hreflang="en" href="https://acroca.com/pwagames/games/queens/"');
  });

  it('gives every game a link preview picture', () => {
    for (const game of GAMES) expect(existsSync(`public/og/${game.id}.png`), `public/og/${game.id}.png: run npm run screenshots -- ${game.id}`).toBe(true);
  });

  it('has a link for shared daily results, which goes straight to today’s challenge', () => {
    const daily = page('es/reto-diario/index.html');
    expect(daily).toContain('<meta property="og:title" content="🧩 ¿Me ganas en el puzzle de hoy?" />');
    expect(daily).toContain('location.replace("../../?lang=es#/daily")');
    expect(daily).toContain('noindex');
    expect(daily).toContain('content="https://acroca.com/pwagames/og/daily-es.png"');
    for (const lang of ['en', 'es']) expect(existsSync(`public/og/daily-${lang}.png`), `public/og/daily-${lang}.png: run npm run og`).toBe(true);
    expect(page('daily/index.html')).toContain('location.replace("../#/daily")');
    expect(page('sitemap.xml')).not.toContain('daily/');
  });

  it('lists every page in the sitemap', () => {
    const sitemap = page('sitemap.xml');
    for (const p of pages.filter((p) => p.file.endsWith('.html') && !p.content.includes('noindex'))) {
      expect(sitemap).toContain(`<loc>${SITE}${p.file.replace(/index\.html$/, '')}</loc>`);
    }
  });
});
