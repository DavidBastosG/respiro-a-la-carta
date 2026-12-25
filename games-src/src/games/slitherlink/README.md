# Slitherlink

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Slitherlink" />

## Rules

Draw a single closed loop along the grid lines. Each number says how many of the four sides of its cell are
part of the loop.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 7×7, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The loop is the outline of a random hole-free region; clues are removed in random order while a solver using
cell counts, dot degrees, no premature loops, inside/outside colouring and 2×2 block enumeration still solves
it. Easy removes clues only while plain counting (cell counts, dot degrees, no early loop) still solves it,
and keeps about 15% more of them than Medium. Hard removes every clue the solver can spare, 0s first and 3s
last, and redraws the loop until counting stalls often (at least 7, 10 or 13 times on 5×5, 6×6, 7×7). Medium
always needs more than counting but stalls fewer times than that: a clue whose removal would take it there
stays.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
