# Minesweeper (no guessing)

Notes for anyone working on this game, people and agents alike. Shared code and conventions are in
[CONTRIBUTING.md](../../../CONTRIBUTING.md). Keep this file in step with the code: when the rules, the sizes or
the generator change, update it in the same pull request.

<img src="screenshot.png" width="240" alt="Minesweeper (no guessing)" />

## Rules

Clear the field without hitting a mine: each number counts the mines in the eight surrounding cells. Every
board can be finished by logic alone, with no forced guesses.

The full rules shown to players, with examples, are in `guide.ts` (English and Spanish).

## Sizes

9×9, 9×12, each in Easy, Medium and Hard. The variants are defined in `logic.ts`. A 9×16 was dropped because its squares were too small to tap safely on a
small phone, where one wrong tap ends the game.

## Puzzle generation

Mines are placed after your first tap, outside its 3×3 area; while a simulated player using single/pair rules,
frontier enumeration and the mine count gets stuck, a mine is moved off the stuck frontier (or the layout is
redrawn). Easy has fewer mines (8 on 9×9, 14 on 9×12) and its simulated player knows only the single-number
rules. Medium has 10 and 19 with the full player. Hard has 14 and 24, and a board is redrawn until it needs a
whole frontier or the mine count worked out at least once, with enough stuck moments besides.

## Files

- `logic.ts`: generator and solvers (no DOM: it runs in the worker)
- `index.ts`: board, input and the game's entry for the registry
- `style.css`: its styles
- `guide.ts`: rules sheet, in English and Spanish
- `es.ts`: Spanish for its other text
- `*.test.ts`: tests
