# Skyscrapers

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Skyscrapers" />

## Rules

Fill a Latin square with building heights. Each clue on the edge says how many buildings are visible from that
side, since taller buildings hide shorter ones.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

4×4, 5×5, 6×6, each in Easy, Medium and Hard. The variants are defined in `index.ts`.

## Puzzle generation

All edge clues are read off a random Latin square, then dropped in random order while a solver (all-different
with hidden singles, plus every row/column arrangement consistent with a clue and the remaining candidates)
still solves it. The difficulty sets how many of the dropped clues are handed back and how often the solver
has to go round the clues again after reading each one on its own: Easy hands back 70% and needs no further
round (one on 6×6); Medium hands back 30%; Hard hands back none and needs at least 2, 3 or 4 rounds (4×4, 5×5,
6×6), each building on what the last one found.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
