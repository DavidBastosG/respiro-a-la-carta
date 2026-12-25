# Thermometers

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Thermometers" />

## Rules

Fill each thermometer with mercury from its bulb, without gaps, so that each row and column holds the given
number of filled cells.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 7×7, 8×8, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The grid is covered by random snaking thermometers, each filled to a random level, and the row/column counts
are read off; layouts are kept when plain deductions are enough to make real progress and a solver using
counts, the mercury rule and one-step lookahead solves them. 10×10 was too slow to find, so it is not offered.
The difficulty follows how far the plain deductions get: Easy has longer thermometers and never needs
lookahead, Medium keeps layouts where the plain deductions settle at least half the grid, and Hard needs
lookahead at least once per row, with the plain deductions settling next to nothing.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
