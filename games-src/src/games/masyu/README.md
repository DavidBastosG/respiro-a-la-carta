# Masyu

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Masyu" />

## Rules

Draw one closed loop through the centres of cells, visiting every pearl. The loop turns on a black pearl and
goes straight on both sides of it; it goes straight through a white pearl and turns just before or after it.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 7×7, 8×8, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The loop is the outline of a random region; the region is hill-climbed (one cell flipped at a time) until the
puzzle with a pearl on every legal site has a single solution that the solver finds, then pearls are thinned
in random order while it still does. The solver uses degree-0-or-2, black/white pearl rules, no premature
loops, and one-step lookahead. Easy never uses lookahead, neither when shaping the loop nor when thinning,
which leaves a few more pearls. Hard makes puzzles until one needs lookahead often (at least 3, 5 or 7 times
on 6×6, 7×7, 8×8). Medium needs it at least once and fewer times than that: a pearl whose removal would take
it that far stays, and a puzzle that never needs it is redrawn.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
