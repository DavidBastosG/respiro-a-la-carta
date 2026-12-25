# Jigsaw Sudoku

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Jigsaw Sudoku" />

## Rules

Sudoku with irregular, jigsaw-shaped regions instead of boxes: every row, column and region holds each digit
exactly once.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 7×7, 9×9, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

N connected regions of N cells are carved out one at a time (rejecting carves that would strand an odd-sized
pocket), a random full grid is found by backtracking, and digits are removed in random order while a solver
using naked/hidden singles and locked candidates between lines and regions still solves it, then again
allowing one-step lookahead. The difficulty follows the solver: Easy removes digits only while naked and
hidden singles alone still solve the grid, then puts back one digit for every two it kept; Medium is the two
passes above, with the lookahead pass held to at most half the lookaheads Hard starts at, and a result that
singles alone solve is thrown away; Hard removes digits while the solution stays unique and keeps only a
thinning that lookahead solves and on which singles and locked candidates get stuck at least 2, 3, 6 or 20
times (5×5, 6×6, 7×7, 9×9). A thinning that misses its level is redone in another order, on a new grid after
every fourth miss.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
