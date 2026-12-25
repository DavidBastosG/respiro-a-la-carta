# Balance

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Balance" />

## Rules

Fill the grid with circles and diamonds. Every row and column holds as many of one as of the other and never
three equal in a row, and the signs between cells say whether the two hold the same shape (=) or different
ones (×).

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Starting from a full random grid with signs on some of its edges, shapes and signs are taken away in random
order (signs later than shapes) as long as the solver, with the techniques of the difficulty, still finishes.
Easy never needs more than signs, no three in a row and counting, and gets back a few clues it could do
without; Medium has to reason about a whole line now and then (one to three times on 6×6); Hard has to, again and
again.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
