# Suguru (Tectonic)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Suguru (Tectonic)" />

## Rules

The grid is cut into regions of one to five cells. A region of three holds 1, 2 and 3, a region of five holds
1 to 5, and equal numbers never touch, not even diagonally.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, 8×8, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Numbers are removed from a random filled grid in random order while it stays solvable: Easy by singles only,
and it gets some back; Medium by singles and locked candidates and then, for the numbers still there, with a
little lookahead (at most half of what Hard asks for), and singles alone must not solve the result; Hard while
there is one solution, and lookahead must solve the result and be needed at least `HARD` times. A thinning
that misses its level is thrown away and the grid thinned again, in another order.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
