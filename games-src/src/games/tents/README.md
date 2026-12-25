# Tents

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Tents" />

## Rules

Pitch one tent next to every tree, matched one to one. Tents never touch each other, not even diagonally, and
the numbers give the tents in each row and column.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Non-touching tents are placed first, each with a tree beside it, and the row/column counts are read off;
layouts are re-rolled until a solver using counts, tree adjacency, tent exclusion and "common neighbour of a
tree's candidates" reasoning solves them. The difficulty decides which layouts are kept: Easy ones never need
the common-neighbour reasoning, settle at least half of the squares beside a tree straight away and finish in
a few rounds; Medium ones leave the solver stuck exactly once with only the common-neighbour reasoning to go
on; Hard ones at least twice.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
