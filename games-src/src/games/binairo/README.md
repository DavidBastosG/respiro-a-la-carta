# Binairo (Takuzu)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Binairo (Takuzu)" />

## Rules

Fill the grid with 0s and 1s. Every row and column holds as many 0s as 1s, never three of the same digit in a
row, and no two rows or two columns are identical.

While playing, cells that break a rule get a dashed red outline: three of a digit in a row, more than half
of a line holding one digit, and a complete row or column that copies another one (both lines are marked).

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Givens are removed from a random valid grid while a line solver (no triples, balance, unique lines) can still
solve it, down to about 30% of the cells. The difficulty sets which rules the removal may rely on and how far
it goes: Easy stops at 40% and never needs more than "no triples" and balance; Medium is the above; Hard goes
down to about 24% and is re-rolled until the two simple rules run dry many times, so that lines have to be
completed by elimination or by the unique-lines rule.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
