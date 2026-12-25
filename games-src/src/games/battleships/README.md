# Battleships

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Battleships" />

## Rules

Find the hidden fleet. The numbers give how many ship cells each row and column holds, a few cells are
revealed, and ships never touch, not even diagonally.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The fleet (on 10×10: four ships of length 1, three of 2, two of 3 and one of 4) is placed at random without
touching; revealed cells (water, single, round ends, middles) are added at random until a solver using
row/column counts, diagonal exclusion, straightness and "which fleet ship can this run still be" reasoning
finishes the grid, then thinned again while it still does. Easy reveals only ship parts, keeps every one and
never needs the fleet reasoning. Medium reveals any cell and thins. Hard reveals only water, thins, and is
redrawn until the fleet reasoning is needed at least three times (twice on 6×6).

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
