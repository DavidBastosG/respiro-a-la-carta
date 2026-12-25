# Mosaic (Fill-a-Pix)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Mosaic (Fill-a-Pix)" />

## Rules

Shade cells so that each number equals the count of shaded cells in the 3×3 block around it, itself included.
The result is a random blobby pattern, not a drawing.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A blobby random picture (noise smoothed by majority votes) is numbered everywhere, then numbers are dropped in
random order, first while plain block-count deductions still solve it and then while one-step lookahead does.
Easy stops at the plain block-count pass and then puts back one number for every two it kept; Medium is the
two passes above; Hard drops numbers with lookahead allowed from the start and tries pictures until the block
counts get stuck at least 5, 8 or 12 times (6×6, 8×8, 10×10), keeping the best of a bounded number of tries
otherwise.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
