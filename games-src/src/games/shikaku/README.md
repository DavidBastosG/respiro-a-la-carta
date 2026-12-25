# Shikaku

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Shikaku" />

## Rules

Cut the grid into rectangles. Each rectangle holds exactly one number, and that number is its area.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

The grid is cut into random rectangles and each rectangle's number is put on a random cell of it. Easy takes
the first layout the two simplest techniques solve. Medium and Hard then move numbers around inside their
rectangles, keeping the moves that make the simpler techniques get stuck more, until overlapping candidate
rectangles (Medium) or one-step lookahead (Hard) are needed.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
