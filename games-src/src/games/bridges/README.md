# Bridges

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Bridges" />

## Rules

Join the numbered islands with straight bridges, one or two per pair. Each island has as many bridges as its
number, bridges never cross, and all islands end up connected.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

7×7, 9×9, 11×11, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Islands are grown by shooting a straight bridge from a random island to a new one (never crossing, never
touching another island), then extra bridges are added between facing islands; numbers are the resulting
bridge counts. Puzzles are kept when a solver using island counts, crossing exclusion and "no closed group /
only one way out" connectivity solves them. Easy has fewer islands and always one whose number settles all its
bridges at once. Medium also needs "at least one bridge this way", once on 7×7 and at
least twice on the bigger grids. Hard has more islands and is redrawn
until it needs the rule that a bridge may not complete a group and cut it off from the rest at least twice,
with many "at least one" steps in between.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
