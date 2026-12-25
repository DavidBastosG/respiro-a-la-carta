# Dominosa

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Dominosa" />

## Rules

The grid shows the numbers of a full double-N domino set. Cut it into dominoes so that every pair of numbers
appears exactly once.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

Double 3 – double 6 (4×5 to 7×8), each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A random domino tiling is dealt a shuffled, randomly flipped copy of the full set. For Easy and Medium, two
dominoes' numbers are swapped again and again until a solver using one-domino-per-cell and one-domino-per-pair
solves the board. Easy is then re-dealt further until about four dominoes in ten touch in only one place, so
there are many places to start. Medium is re-dealt further until those two rules settle at least half of the
board and then stall, so that one-step lookahead is needed to finish: at least once, and fewer times than on
Hard. Hard is a fresh deal, drawn again until it needs lookahead several times (2 to 4, by size); such deals
have almost no openings.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
