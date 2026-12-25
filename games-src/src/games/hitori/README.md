# Hitori

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Hitori" />

## Rules

Shade cells so that no number repeats in any row or column. Shaded cells may not touch side by side, and the
unshaded cells must stay connected.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 7×7, 8×8, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

A random connected, non-touching shading is laid over a random Latin square and each shaded cell copies a
number from its row or column; layouts are re-rolled until a solver using sandwich/pair patterns,
shade/unshade propagation and connectivity (cut cells) solves it. A layout is also re-rolled if a number that
appears once in its row and column could be shaded on top of the solution without breaking a rule, which would
be a second answer. Easy keeps re-rolling until the patterns and propagation solve it alone, with no
connectivity. Medium takes the first layout that works. Hard re-rolls until connectivity is needed at least
three separate times, with at least a fifth of the grid still undecided when the simple rules first run dry.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
