// What a game's guide.ts is written with: the shapes of a rules sheet and its example drawings.

/** How an overlay line is drawn; see `drawLine` in example.ts. */
export type LineStyle =
  | 'loop'
  | 'edge'
  | 'cross'
  | 'bridge'
  | 'bridge2'
  | 'thermo'
  | 'mercury'
  | 'mercury-gap'
  | 'path-a'
  | 'path-b'
  | 'trail'
  | 'same'
  | 'diff'
  | 'domino';

export interface Drawing {
  /** Rows of space-separated tokens; see `parse` in example.ts. */
  grid: string[];
  /** Rows of region letters matching `grid` (`.` for none). Different letters get a wall between them. */
  regions?: string[];
  /** `tint` colours each region, `outline` only draws the walls, `cage` draws dashed outlines. Defaults to tint. */
  regionStyle?: 'tint' | 'outline' | 'cage';
  /** Small corner label (a cage clue) per region letter. */
  labels?: Record<string, string>;
  /** `dots` puts dots on the corners, `centres` in the squares, `bare` draws nothing. Defaults to a ruled grid. */
  board?: 'grid' | 'dots' | 'centres' | 'bare';
  /** Lines over the grid, as `x,y` points: corners for `edge`, `cross`, `same` and `diff`, square centres for the rest. */
  lines?: [LineStyle, string][];
  /** Marks the example as a correct position or as a broken rule. */
  mark?: 'ok' | 'bad';
}

export interface Example extends Drawing {
  caption: string;
}

export interface Guide {
  /** The goal in a few words, shown under the board while playing. */
  aim: string;
  goal: string;
  rules: string[];
  controls: string[];
  examples: Example[];
  tips: string[];
}

/** The same thing in both languages. */
export type Bi<T> = { en: T; es: T };

/** A game's rules sheet as it is written down, in `src/games/<game>/guide.ts`. */
export type RawGuide = Omit<{ [K in keyof Guide]: Bi<Guide[K]> }, 'examples'> & {
  examples: Bi<Example>[];
  /**
   * The line that ends the controls. Left out, it is the usual one about Undo and Check; a game without
   * those buttons says `null`, and one with only some of them gives its own.
   */
  common?: Bi<string> | null;
};

/** An example drawing with its caption in both languages. */
export const ex = (drawing: Drawing | string[], en: string, es: string): Bi<Example> => {
  const d = Array.isArray(drawing) ? { grid: drawing } : drawing;
  return { en: { ...d, caption: en }, es: { ...d, caption: es } };
};

/** The 2×2 boxes of a 4×4 Sudoku. */
export const BOXES = ['a a b b', 'a a b b', 'c c d d', 'c c d d'];
/** Four T-shaped regions that tile a 4×4 grid. */
export const PINWHEEL = ['a a a b', 'c a b b', 'c c d b', 'c d d d'];
