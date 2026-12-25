# Kuromasu

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Kuromasu" />

## Rules

Shade cells so each number sees exactly that many cells (itself included) along its row and column until a
shaded cell. Shaded cells never touch side by side and the unshaded cells stay connected.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 7×7, 9×9, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A random non-touching, connectivity-preserving shading is numbered everywhere, then numbers are dropped in
random order while a solver using visibility bounds (per-direction minimum/maximum runs), shaded-neighbour
exclusion, white connectivity (cut cells) and one-step lookahead still solves the grid. Easy drops numbers
only while the plain deductions (no lookahead) still solve the grid, then puts back one number for every two
it kept; Medium also keeps the numbers without which the plain deductions would get stuck more than 3, 5 or 8
times (5×5, 7×7, 9×9), and they always get stuck at least once; Hard generates up to 16, 8 or 4 grids (5×5, 7×7, 9×9) and keeps the first on
which the plain deductions get stuck at least 5, 15 or 24 times, or the one where they get stuck most.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
