# Queens (Star Battle)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Queens (Star Battle)" />

## Rules

Place one queen in every row, every column and every colored region. No two queens may touch, not even
diagonally.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

7×7 – 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Regions are grown around a random queen placement, then reshaped by hill-climbing until a solver using
singles, region/line confinement and one-step lookahead solves it; puzzles that need only singles are rejected
as too easy. The difficulty follows what the solver needed: Easy stops at regions that fit a single line,
Medium needs more, and Hard has no regions under three cells and is reshaped further until the solver gets
stuck many times.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
