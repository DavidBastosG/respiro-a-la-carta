import { BOXES, ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each digit once in every row, column and box.', es: 'Cada dígito una vez en cada fila, columna y caja.' },
  goal: {
    en: 'Fill every square with a digit so that no digit repeats in any row, column or box.',
    es: 'Llena cada casilla con un dígito de modo que ninguno se repita en ninguna fila, columna o caja.',
  },
  rules: {
    en: [
      'A 9×9 grid uses the digits 1 to 9, a 6×6 grid 1 to 6 and a 4×4 grid 1 to 4.',
      'Each row contains every digit exactly once.',
      'Each column contains every digit exactly once.',
      'Each box (marked by thick lines: 3×3 on 9×9, 2 rows by 3 columns on 6×6, 2×2 on 4×4) contains every digit exactly once.',
      'The digits in bold are given and can’t be changed; yours are blue.',
    ],
    es: [
      'Una cuadrícula 9×9 usa los dígitos del 1 al 9, una 6×6 del 1 al 6 y una 4×4 del 1 al 4.',
      'Cada fila contiene cada dígito exactamente una vez.',
      'Cada columna contiene cada dígito exactamente una vez.',
      'Cada caja (marcada con líneas gruesas: 3×3 en 9×9, 2 filas por 3 columnas en 6×6, 2×2 en 4×4) contiene cada dígito exactamente una vez.',
      'Los dígitos en negrita vienen dados y no se pueden cambiar; los tuyos son azules.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible digits in small. Entering a digit removes it from the notes in its row, column and box.',
      'The selected square’s row, column and box are shaded, and matching digits are highlighted.',
      'A digit that repeats in its row, column or box turns red. A number on the pad dims once it is placed everywhere.',
      'Pick the size (4×4, 6×6 or 9×9) when you start a new puzzle.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla. Al poner un dígito se quita de las notas de su fila, columna y caja.',
      'La fila, columna y caja de la casilla seleccionada se sombrean, y los dígitos iguales se resaltan.',
      'Un dígito que se repite en su fila, columna o caja se pone rojo. Un número del teclado se atenúa cuando ya está colocado en todas partes.',
      'Elige el tamaño (4×4, 6×6 o 9×9) al empezar un nuevo puzzle.',
    ],
  },
  examples: [
    ex(
      { grid: ['1 . . .', '. . . 1', '. 1 :x :x', '. . *1 :x'], regions: BOXES, regionStyle: 'outline' },
      'Where does the 1 go in the bottom-right box? The third row and the last column already have a 1, which rules out three squares (✕). Only one is left.',
      '¿Dónde va el 1 en la caja de abajo a la derecha? La tercera fila y la última columna ya tienen un 1, lo que descarta tres casillas (✕). Solo queda una.',
    ),
    ex(
      { grid: ['. 2 . .', '3 *4 . .', '. . . .', '. 1 . .'], regions: BOXES, regionStyle: 'outline' },
      'The highlighted square has a 3 in its row and a 2 and a 1 in its column. The only digit left for it is 4.',
      'La casilla resaltada tiene un 3 en su fila y un 2 y un 1 en su columna. El único dígito que le queda es el 4.',
    ),
  ],
  tips: {
    en: [
      'Pick a digit and a box, row or column, and look for the only square where that digit still fits, as in the first example.',
      'Or pick a square and rule out every digit it can see, as in the second example. This works best on crowded rows and boxes.',
      'If a digit only fits in squares of one row or column within a box, it must go in one of them: remove it from the rest of that row or column.',
      'Use Notes when you get stuck. Two squares of a row, column or box that can only hold the same two digits keep those digits for themselves: remove them from the rest.',
      'Every 4×4, 6×6 Easy and Medium, and 9×9 Easy almost always need only the first two tips. A 6×6 Hard or a 9×9 Medium also needs one or both of the others. A 9×9 Hard goes further: you have to combine notes from several rows, columns and boxes.',
    ],
    es: [
      'Elige un dígito y una caja, fila o columna, y busca la única casilla donde ese dígito aún cabe, como en el primer ejemplo.',
      'O elige una casilla y descarta todos los dígitos que ve, como en el segundo ejemplo. Funciona mejor en filas y cajas muy llenas.',
      'Si en una caja un dígito solo cabe en casillas de la misma fila o columna, acabará en una de ellas: quítalo del resto de esa fila o columna.',
      'Usa Notas si te atascas. Dos casillas de una fila, columna o caja que solo admiten los mismos dos dígitos se los quedan: quítalos del resto.',
      'Todos los 4×4, los 6×6 fáciles y medios y los 9×9 fáciles salen casi siempre con los dos primeros consejos. Un 6×6 difícil o un 9×9 medio pide también alguno de los otros dos, o ambos. Un 9×9 difícil va más allá: hay que cruzar notas de varias filas, columnas y cajas.',
    ],
  },
};
