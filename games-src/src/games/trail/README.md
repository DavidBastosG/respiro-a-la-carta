# Trail

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Trail" />

## Rules

Draw one path that visits every cell once. It starts on 1, ends on the highest number and passes the numbers
in between in order.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 7×7, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A random path covers the grid with a number on every cell, and numbers are taken away in random order while
the solver still finishes: Easy without lookahead, and it gets a few of them back (one for every three it
can't do without); Medium without and then, for the numbers still there, with lookahead; Hard with lookahead
from the start, and it keeps the path that needs it most.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
