# Fillomino

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Fillomino" />

## Rules

Fill every cell with a number so that each group of touching equal numbers has exactly that many cells.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 8×8, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The grid is cut into random polyominoes (equal-sized neighbours are rejected) and each cell holds its piece's
size; numbers are then removed in random order, first while plain deductions (group capacity, closed groups,
forced growth) still solve it, then again allowing one-step lookahead. Easy stops after the first pass, so
group capacity, closed groups and forced growth are enough; Medium is both passes, with the second held to at
most 11, 8 or 35 lookaheads (5×5, 6×6, 8×8), and it always needs at least one; Hard allows lookahead from the
first removal and keeps only a thinning on which the plain deductions get stuck at least 22, 38 or 70 times
(5×5, 6×6, 8×8). A thinning that misses its level is redone in another order, on a new grid after every third
miss.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
