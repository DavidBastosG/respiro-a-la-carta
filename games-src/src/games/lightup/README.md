# Light Up (Akari)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Light Up (Akari)" />

## Rules

Place bulbs so every cell that isn't a wall is lit. A bulb shines along its row and column until a wall, bulbs
never light each other, and a number on a wall says how many bulbs touch it.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

6×6, 8×8, 10×10, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Random walls, then bulbs are dropped on any cell nothing lights yet (so none sees another) and every wall is
numbered; numbers are thinned in random order while a solver using wall counts, "someone must light every
cell" and one-bulb-per-run still solves the puzzle. The difficulty follows how much the wall numbers do on
their own: Easy keeps about 70% of them and at most one bulb has to be found by "only one place can light this
cell"; Medium thins them as far as they go; Hard does too and is re-rolled until the numbers run dry many
times, so that more than half the bulbs come from that reasoning.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
