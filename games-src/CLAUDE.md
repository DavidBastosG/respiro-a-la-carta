# Working in this repo

## Where things are

- [CONTRIBUTING.md](CONTRIBUTING.md) has the commands, the project layout, how puzzle generation
  works and the rules every change follows. Read it first.
- Each game has its own `src/games/<game>/README.md`: rules, sizes and how its puzzles are
  generated and graded. Read it before working on that game, and update it in the same pull
  request when the rules, the sizes or the generator change. A new game gets one too.
- The main `README.md` is for players and visitors: keep it short, and only add a game to its list.
- Screenshots (`docs/menu.png`, `src/games/<game>/screenshot.png`) are taken by
  `npm run screenshots`. In a pull request that changes how a game looks, or adds one, retake
  that game's with `npm run screenshots -- <game>` and commit it; a change to the shared look or
  to the menu retakes them all (`npm run screenshots`). Each one only changes when the game looks
  different, so commit whatever the script changed, including the link previews in `public/og/`.
  When Queens looks different, also re-record `docs/demo.gif` with `npm run demo`.
- Each game also gets a web page with its rules, made at build time from its `guide.ts` (see
  "Web pages" in CONTRIBUTING.md); it needs nothing by hand.

## Git workflow

- Commit work on the session's feature branch, push it, and open a pull request against `main`
  straight away, without auto-merge. Cloudflare builds the branch and comments a preview
  link on the pull request, so the owner can try the change as well as read the diff. Wait for
  them to say they're happy with it; push follow-up fixes to the same branch.
- Once they are, squash-merge the pull request. If the `build` check is still running, enable
  auto-merge with **squash** instead, and GitHub merges it when the check passes. The branch
  is deleted on merge. Don't push to `main` directly; it is protected.
- Don't watch or subscribe to the pull request. If the owner reports a failed check, fix it
  on the same branch and push again.
- After the merge, restart the local branch from the latest `origin/main` before doing more
  work, since the squash commit replaces the branch's commits.

## What's new

- The menu has a "What's new" list for players, kept by hand in `src/core/changelog.ts`. In a
  pull request that changes something a player would notice (a new game, a new option, a rule
  that works differently), add one short, plain line at the top, dated the day it is written,
  in English and Spanish. Leave out small fixes, dependency bumps and internal work.
- The version shown under that list is the commit's date and short hash, set by
  `vite.config.ts` at build time. Nothing needs bumping or tagging.
