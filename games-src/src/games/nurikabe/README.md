# Nurikabe

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Nurikabe" />

## Rules

Flood the grid with sea, leaving islands. Each island contains exactly one number and has that many cells; the
sea is one connected area with no 2×2 pools.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

7×7 – 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Islands are grown on an all-sea grid (no 2×2 pools, connected sea), then a local search flips cells or moves
numbers near whatever the solver can't decide, until a solver using reachability, sea/island bottlenecks, pool
rules and per-island completions solves it; a layout of which the solver decides less than half at first is
redrawn rather than repaired. Easy runs the whole search with the basic techniques only (touching and complete
islands, pools, forced exits, reachability), so nothing else is ever needed. Medium and Hard take a finished
layout and keep flipping cells and moving numbers, while it stays solvable, until those basic techniques get
stuck the right number of times and bottlenecks or island completions have to step in: at least size − 2 times
for Hard, at least once and fewer than that for Medium. A layout that won't get there is swapped for another.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
