# Numberlink

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Numberlink" />

## Rules

Connect each pair of equal numbers with a path. Paths never cross or share cells, and together they must fill
every cell of the grid.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 7×7, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A random Hamiltonian path of the grid (a snake shuffled by random "backbite" moves) is cut into pieces, whose
ends become the pairs. A layout is kept when a solver using cell degrees (1 at a number, 2 elsewhere), no
closed loops, no joining different pairs and one-step lookahead solves it and the counting solver agrees it is
unique. 8×8 and larger were too slow to find, so they are not offered. Easy cuts the path into more pieces
(about half as many again) and keeps layouts that need no lookahead. Medium needs lookahead at least once and
fewer times than Hard asks for: it keeps a layout that does as it stands, or takes one that needs none and
makes a single change (two neighbouring pieces joined, or an end shifted by one cell) that makes it so. Hard
joins neighbouring pieces or shifts their ends again and again while the solver still finishes, until fewer,
longer paths are left, and keeps the result only if lookahead is needed at least size − 3 times; otherwise it
starts from another layout.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
