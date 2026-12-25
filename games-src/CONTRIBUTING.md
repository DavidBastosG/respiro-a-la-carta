# Contributing

Bug reports, ideas and pull requests are welcome.

- **Bugs**: open an issue with the game, the size and level, and the puzzle code shown under the
  game title (e.g. `#CTFVNV`), which makes the exact puzzle reproducible.
- **Ideas**: a new game, an option, a rule that feels off: open an issue and describe it.
- **Changes**: fork, branch, and open a pull request against `main`. CI runs the unit tests, a
  production build and the browser tests on every pull request.

## Getting started

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # type-check + production build into dist/, with the games' web pages
npm run e2e      # browser tests of the build in dist/ (Playwright; first `npx playwright install chromium`)
npm run icons    # regenerate PWA icons in public/
npm run screenshots  # retake the READMEs' screenshots and the games' link previews (or `-- queens` for one game)
npm run demo     # re-record docs/demo.gif, the Queens clip at the top of the README (needs ffmpeg)
```

Run `npm test`, `npm run build` and `npm run e2e` before opening a pull request.

## Project layout

```
src/main.ts              menu + routing
src/style.css            styles of the app and of what several games share
src/core/                shell (app bar, timer, undo, check, autosave), worker, input helpers,
                         number pad shared by the number games
src/core/changelog.ts    the menu's "What's new" list
src/pages/               the games' web pages (written into dist/ by scripts/pages.mjs)
src/games/registry.ts    games in menu order
src/games/<game>/        everything of one game:
                           README.md  its rules, sizes and how its puzzles are generated
                           logic.ts   generator + solvers (no DOM: the worker runs it)
                           index.ts   board, input and the game's entry for the registry
                           style.css  its styles
                           guide.ts   its rules sheet, in English and Spanish
                           es.ts      Spanish for its other text
                           *.test.ts  tests
                           screenshot.png  shown in the READMEs (made by `npm run screenshots`)
docs/menu.png            the menu, shown in the main README (made by `npm run screenshots`)
docs/demo.gif            a Queens puzzle being solved, at the top of the main README (made by `npm run demo`)
public/og/<game>.png     the link preview of each game's web page (made by `npm run screenshots`)
public/og/daily-<lang>.png  the link preview of a shared daily challenge result (made by `npm run og`)
e2e/                     browser tests of the built app (Playwright)
```

Working on one game? Start with its `README.md`.

## How the app works

Every game shares the same app bar: **New** (pick a size and difficulty, restart, settings, rules),
**Undo**, **Check** (flags entries that contradict the solution) and a **timer**. Progress is saved
per game, and best times per game, size and difficulty. Menu cards show the puzzle in progress or
the best time, and a heart marks a favourite, listed first. Minesweeper has no Undo or Check:
opening a mine ends the game, with an option to retry the same board.

The menu opens with a **daily challenge** (`src/core/daily.ts`, at `#/daily`): one puzzle a day, the same
for everyone, with no server. The games take turns, one a day, each at its default size and difficulty
(Minesweeper sits out: its mines are laid after the first tap). The puzzle's seed comes from the day's number
in the player's own calendar, and generators are pure functions of a variant and a seed, so every device makes
the same puzzle: keep them free of `Math.random` and the clock, and know that changing a generator, or a game's
default variant, changes its daily puzzles too. Change the turns only by adding a schedule from a day still to
come (see `SCHEDULES`). The challenge is saved apart from the game's own puzzle, can't be restarted or swapped,
counts the times Check was used, and once solved offers a spoiler-free result to share, such as
`🧩 Daily challenge #42 · Queens`, `⏱️ 1:37 · no hints` and `Can you beat me?` with a link to `daily/` (`es/reto-diario/`):
a page made by `scripts/pages.mjs` that gives the link its preview and sends whoever opens it straight on to
today's puzzle.

Sharing, from the menu or a daily challenge result, opens a sheet (`src/core/share.ts`) with the link as a QR code,
for someone nearby, and a button for the phone's own share menu.

The language follows the phone's by default, can be switched with the EN / ES selector on the
menu, and `?lang=es` (or `?lang=en`) in a link opens the app in that language.

## Web pages

The app has one address, and the games open behind `#/<game>`, which search engines don't see as
pages of their own. So the build also writes a plain web page per game and language, with its
rules and example drawings from `guide.ts`, its other names (`aka` in its `index.ts`) and a
**Play** button into the app: `games/<game>/` in English, `es/juegos/<game>/` in Spanish, an
index of all the games in each, and `sitemap.xml`. `src/pages/pages.ts` makes them and
`scripts/pages.mjs` writes them into `dist/` after `vite build`, drawing the examples with the app's
own code on a stand-in DOM ([happy-dom](https://github.com/capricorn86/happy-dom)) and borrowing its
stylesheet. The service worker leaves them alone. Each page's link preview is
`public/og/<game>.png`, made by `npm run screenshots` from the game's screenshot.

## Puzzle generation

Generators live in `src/games/<game>/logic.ts` and are pure functions of a variant (size and
difficulty) and a seed. They run in a Web Worker (`src/core/worker.ts`) with a loading indicator,
so the UI never freezes. Once a puzzle has its first move, the next one of the same kind is made
in the background, so "Next puzzle" has it ready; a generation that runs past 30 seconds is given
up, with a "Try again" button.

Each generator pairs a *logic solver* (constraint propagation using human techniques only) with a
*counting solver* (propagation + backtracking that stops after finding two solutions). A puzzle is
only accepted if the logic solver solves it completely, which proves its solution is unique and
reachable without guessing. Tests check every generated puzzle with the counting solver and an
independent rule checker. The difficulty follows which techniques the logic solver needed and how
often; each game's `README.md` says how.

## Guidelines

- Every generated puzzle must have exactly one solution, reachable by logic alone. New or
  changed generators need tests that verify this with the counting solver.
- A game's `defaultVariant` is what the daily challenge is made from, so changing it changes that day's puzzle.
  Someone who has never solved the game starts on `firstVariant` instead: the easy level of the same size,
  unless the game names another.
- The line under the board shows the game's goal (`aim` in its `guide.ts`) whenever there is no message. When the
  game's `looksDone` says nothing is left to fill in and the puzzle still isn't solved, it says so instead.
- A drag never changes what is already on the board: `cyclePaint` in `src/core/pointer.ts` only fills empty squares.
- User-facing text needs a Spanish translation: in the game's own `es.ts`, or in
  `src/core/es.ts` for the app itself and for text more than one game uses. Rules go in the
  game's `guide.ts`, in both languages.
- Keep the game's `README.md` in step with its code: update it when the rules, the sizes or the
  generator change.
- A change players will notice (a new game, a new option, a rule that works differently) gets
  one short, plain line at the top of `src/core/changelog.ts`, in English and Spanish. Small
  fixes and internal work don't.

## Adding a game

A new game is a folder, `src/games/<game>/`, named after the game's id, with the files listed
above. The generator, the rules and the Spanish text are found by the folder; the only other code
to touch is one line in `src/games/registry.ts`, which puts the game on the menu. Also add the
game to the list in the main `README.md`, and take its screenshot with `npm run screenshots -- <game>`,
which also makes its link preview. Its web page comes with the build.

## Screenshots

The screenshots in the READMEs are taken by `scripts/screenshots.mjs`, always of the same puzzle
with the clock stopped, so a picture only changes when the game looks different. When a pull
request changes how a game looks, or adds one, retake its screenshot with
`npm run screenshots -- <game>` and commit it; a change to the shared look or the menu retakes
them all with `npm run screenshots`. The same run remakes each game's link preview in `public/og/`.
A change to how Queens looks also calls for a new `docs/demo.gif` (`npm run demo`).
The menu's and a few games' screenshots are also the app's own, which install prompts and app stores show:
the build copies them from where they are (`SCREENSHOTS` in `vite.config.ts`).

## Deployment

`.github/workflows/deploy.yml` tests, builds, and publishes to GitHub Pages on every push to
`main`. Pull requests get a preview build on Cloudflare.

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
