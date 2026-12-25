# Nonogram

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Nonogram" />

## Rules

Work out which squares are filled; the result is a random pattern, not a drawing. The numbers beside each row and column give the lengths of its runs of filled cells,
in order, with at least one empty cell between runs.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5 and 10×10, each in Easy, Medium and Hard. 10×10 Medium is the default and what the daily challenge uses; a
newcomer starts on 5×5 Easy. The variants are defined in `logic.ts`.

## Puzzle generation

Random pictures are kept only if a line solver fully solves them. The difficulty follows how that solve goes
when every line is worked in rounds: Easy pictures are fuller and their clues alone settle at least half the
grid, with at most four rounds in all (three on 5×5); Medium takes any picture the solver finishes; Hard pictures are
sparser, give away a fifth of the grid at most on the first round and need twelve rounds or more of playing
rows off against columns (on 5×5, two fifths at most and five rounds or more).

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
