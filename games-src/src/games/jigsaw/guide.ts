import { ex, PINWHEEL, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Each digit once in every row, column and region.', es: 'Cada dígito una vez en cada fila, columna y región.' },
  goal: {
    en: 'Fill the grid with digits so that every row, column and irregular region contains each digit once.',
    es: 'Rellena la cuadrícula con dígitos para que cada fila, columna y región irregular contenga cada dígito una vez.',
  },
  rules: {
    en: [
      'Each row and each column holds the digits 1 to N exactly once (N is the grid size).',
      'Instead of square boxes, the grid is split into N irregular regions of N squares, marked by thick lines and soft colors. Colors repeat: the thick lines are what separate one region from another. Each region also holds every digit exactly once.',
      'The digits in bold are given and can’t be changed.',
    ],
    es: [
      'Cada fila y cada columna contiene los dígitos de 1 a N exactamente una vez (N es el tamaño de la cuadrícula).',
      'En lugar de cajas cuadradas, la cuadrícula se divide en N regiones irregulares de N casillas, marcadas con líneas gruesas y colores suaves. Los colores se repiten: lo que separa una región de otra son las líneas gruesas. Cada región también contiene cada dígito exactamente una vez.',
      'Los dígitos en negrita vienen dados y no se pueden cambiar.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible digits in small.',
      'Squares sharing a row, column or region with the selected one are highlighted; clashing digits turn red.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla.',
      'Las casillas que comparten fila, columna o región con la seleccionada se resaltan; los dígitos que chocan se ponen rojos.',
    ],
  },
  examples: [
    ex(
      { grid: ['1 2 3 4', '3 4 1 2', '2 1 4 3', '4 3 2 1'], regions: PINWHEEL, mark: 'ok' },
      'A solved 4×4: every row, every column and each of the four colored regions holds 1, 2, 3 and 4.',
      'Un 4×4 resuelto: cada fila, cada columna y cada una de las cuatro regiones de color contiene 1, 2, 3 y 4.',
    ),
    ex(
      { grid: ['1 2 3 .', '. *4 . .', '. . . .', '. . . .'], regions: PINWHEEL },
      'The region at the top already holds 1, 2 and 3, so its fourth square must be 4. Follow the thick lines: the region dips into the second row.',
      'La región de arriba ya tiene 1, 2 y 3, así que su cuarta casilla debe ser 4. Sigue las líneas gruesas: la región baja hasta la segunda fila.',
    ),
  ],
  tips: {
    en: [
      'Look for a digit that can go in only one square of a region, row or column.',
      'If a digit of a region can only go in one row, it can’t go anywhere else in that row (and the same for columns). It works the other way too: if a digit of a row only fits inside one region, rule it out of the rest of that region.',
      'If a region fills a whole row but for one square and pokes out into another row, the square that pokes out and the one missing from the row hold the same digit. You can see it in the two 4s at the top of the first example.',
      'Easy puzzles need only the first tip and give extra digits. Medium ones also need the second and, now and then (on 9×9, most of the time), trying a digit out. Hard ones get stuck again and again: try a digit in a square with few options and, if some row, column or region is left with no place for a digit, rule it out.',
    ],
    es: [
      'Busca un dígito que solo pueda ir en una casilla de una región, fila o columna.',
      'Si un dígito de una región solo puede ir en una fila, no puede ir en ningún otro lugar de esa fila (y lo mismo con las columnas). También al revés: si en una fila un dígito solo cabe dentro de una región, quítalo del resto de esa región.',
      'Si una región ocupa toda una fila menos una casilla y asoma por otra fila, la casilla que asoma y la que falta en la fila llevan el mismo dígito. Se ve en los dos 4 de arriba del primer ejemplo.',
      'Los puzzles fáciles solo necesitan el primer consejo y dan dígitos de más. Los medios piden también el segundo y, a veces (en 9×9, casi siempre), probar un dígito. Los difíciles se atascan una y otra vez: prueba un dígito en una casilla con pocas opciones y, si alguna fila, columna o región se queda sin sitio para un dígito, descártalo.',
    ],
  },
};
