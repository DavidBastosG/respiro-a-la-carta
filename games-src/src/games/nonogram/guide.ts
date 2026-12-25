import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each number is a group of filled squares in a row, with at least one gap between groups.', es: 'Cada número es un grupo de casillas rellenas seguidas. Entre dos grupos, al menos un hueco.' },
  goal: {
    en: 'Work out which squares are filled and which are empty, so that every row and column matches its numbers. The result is a random pattern, not a drawing.',
    es: 'Decide qué casillas se rellenan y cuáles quedan vacías para que cada fila y cada columna cumpla sus números. El resultado es un patrón al azar, no un dibujo.',
  },
  rules: {
    en: [
      'The numbers beside a row (or above a column) are the lengths of its runs of filled squares, in order from left to right (or top to bottom).',
      'Two runs are always separated by at least one empty square.',
      'When the runs of a line match its clue, its numbers turn grey. That doesn’t mean they are in the right place: the lines crossing it have to match too.',
    ],
    es: [
      'Los números junto a una fila (o sobre una columna) son las longitudes de sus tramos de casillas rellenas, en orden de izquierda a derecha (o de arriba abajo).',
      'Dos tramos siempre están separados por al menos una casilla vacía.',
      'Cuando los tramos de una línea coinciden con su pista, sus números se ponen grises. Eso no garantiza que estén en su sitio: las líneas que la cruzan también tienen que cumplirse.',
    ],
  },
  controls: {
    en: [
      'Pick Fill or Block at the bottom. Fill paints a square; Block puts a ✕ on a square you know is empty. The ✕ marks are optional: you only need to fill the right squares.',
      'Tap a square to mark it, or drag to mark several at once. A drag stays on the row or column where it started; go back to undo the last squares.',
      'Tap a square that already has the selected mark to clear it.',
      'Dragging only changes squares in the same state as the first one you touched, so it never overwrites your other marks.',
    ],
    es: [
      'Elige Rellenar o Bloquear abajo. Rellenar pinta una casilla; Bloquear pone una ✕ en una casilla que sabes que está vacía. Las ✕ son opcionales: basta con rellenar las casillas correctas.',
      'Toca una casilla para marcarla, o arrastra para marcar varias a la vez. El arrastre se queda en la fila o columna donde empezó; si te pasas, vuelve atrás.',
      'Toca una casilla que ya tiene la marca seleccionada para borrarla.',
      'Al arrastrar solo cambian las casillas que están en el mismo estado que la primera que tocaste, así que nunca pisa tus otras marcas.',
    ],
  },
  examples: [
    ex(
      ['^3_2 . # # # . . # # . .'],
      'The clue “3 2” means a run of three, then at least one empty square, then a run of two. This is one of several ways to fit them in the row.',
      'La pista «3 2» significa un tramo de tres, al menos una casilla vacía y un tramo de dos. Esta es una de las varias formas de colocarlos en la fila.',
    ),
    ex(
      ['^7 . . . # # # # . . .'],
      'A run of 7 in a row of 10 can sit anywhere from the far left to the far right, but the four middle squares are filled in every case. Fill them straight away.',
      'Un tramo de 7 en una fila de 10 puede ir desde el extremo izquierdo hasta el derecho, pero las cuatro casillas centrales quedan rellenas en todos los casos. Rellénalas enseguida.',
    ),
    ex(
      ['^4_5 # # # # :blocked # # # # #'],
      '“4 5” needs 4 + 1 + 5 = 10 squares, so in a row of 10 there is only one way to place it.',
      '«4 5» necesita 4 + 1 + 5 = 10 casillas, así que en una fila de 10 solo hay una forma de colocarla.',
    ),
  ],
  tips: {
    en: [
      'Add up a line’s numbers plus one gap between each of them. The closer that total is to the length of the line, the more squares you can fill straight away.',
      'Any run longer than half the line always covers the middle squares.',
      'When a run is complete, block the squares at both of its ends.',
      'Block squares you know are empty; it makes the remaining clues easier to place.',
      'In Easy puzzles the clues alone settle at least half the squares before you have to compare rows with columns. Medium ones vary: some open up at once and others slowly. Hard ones give little away at first: expect to go back and forth between rows and columns many times, a square or two at a time.',
    ],
    es: [
      'Suma los números de una línea más un hueco entre cada uno. Cuanto más se acerque ese total a la longitud de la línea, más casillas puedes rellenar de inmediato.',
      'Cualquier tramo más largo que media línea siempre cubre las casillas centrales.',
      'Cuando un tramo esté completo, bloquea las casillas de sus dos extremos.',
      'Bloquea las casillas que sabes vacías; así es más fácil colocar las pistas restantes.',
      'En los puzzles fáciles las pistas por sí solas resuelven al menos la mitad de las casillas antes de tener que comparar filas con columnas. Los medios varían: unos se abren enseguida y otros poco a poco. Los difíciles apenas dan nada al principio: tendrás que ir y venir entre filas y columnas muchas veces, una o dos casillas cada vez.',
    ],
  },
};
