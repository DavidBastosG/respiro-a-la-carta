# Futoshiki

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Futoshiki" />

## Rules

Fill a Latin square while obeying the greater-than and less-than signs between neighbouring cells.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

5×5, 6×6, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

Signs and a few givens are drawn from a random Latin square and thinned while a solver using inequality
chains, singles and subsets still solves it. Easy is thinned using only bounds passed along the signs and
singles, then gets clues back (14 signs and 4 givens on 5×5, 20 and 6 on 6×6); Medium is thinned with all the
techniques and re-rolled until those simple ones run dry at least once but fewer times than on Hard (exactly
once on 5×5, once or twice on 6×6); Hard starts from all the signs instead of half, so it ends up with hardly
any givens and no clue to spare, and is re-rolled until the simple techniques run dry at least twice (three
times on 6×6).

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
