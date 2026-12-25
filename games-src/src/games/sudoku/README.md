# Sudoku

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Sudoku" />

## Rules

The classic: every row, column and box holds each digit exactly once.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

4×4, 6×6, 9×9, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Clues are removed from a random grid while the solution stays unique and a human-style solver still finishes
it at the chosen level. On 9×9 that is singles (Easy); locked candidates and pairs (Medium, singles alone must
fail); triples, X-Wing, Swordfish and XY-Wing (Hard, Medium techniques must fail). Smaller grids leave little
room for technique, so there the levels mostly differ in how many clues are left: 8–10, about 6 or the minimum
of 4 on 4×4, all solvable by singles; 16–18 or 12–14 on 6×6, both by singles, while a 6×6 Hard keeps 9–12 and
needs a locked candidate or a pair.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
