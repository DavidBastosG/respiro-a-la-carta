import type { Lang } from '../core/i18n';

/** Each language's folder of game pages (see pages.ts), from the root of the app. */
export const PAGES_DIR: Record<Lang, string> = { en: 'games/', es: 'es/juegos/' };

/**
 * The daily challenge's link, which shared results carry: a page with a link preview for the challenge, which
 * sends whoever opens it straight on to today's puzzle in the app.
 */
export const DAILY_DIR: Record<Lang, string> = { en: 'daily/', es: 'es/reto-diario/' };
