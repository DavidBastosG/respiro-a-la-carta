import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'No repeats in a row or column. Obey the signs.', es: 'Sin repetir en filas ni columnas. Respeta los signos.' },
  goal: {
    en: 'Fill the grid with the digits 1 to N, obeying the “greater than” signs between squares.',
    es: 'Llena la cuadrícula con los dígitos del 1 al N, respetando los signos «mayor que» entre casillas.',
  },
  rules: {
    en: [
      'Each row and column contains every digit from 1 to N exactly once (N is the grid size).',
      'A sign between two squares, side by side or one above the other, compares them: its point aims at the smaller digit and its open side faces the larger one.',
      'Digits on a grey background are given.',
      'A sign turns red when the digits on both sides break it.',
    ],
    es: [
      'Cada fila y columna contiene todos los dígitos del 1 al N exactamente una vez (N es el tamaño de la cuadrícula).',
      'Un signo entre dos casillas, una al lado de otra o una encima de otra, las compara: su punta señala al dígito menor y su lado abierto mira al mayor.',
      'Los dígitos sobre fondo gris vienen dados.',
      'Un signo se pone rojo cuando los dígitos a ambos lados lo incumplen.',
    ],
  },
  controls: {
    en: ['Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.', 'Turn on Notes (✎) to jot down a square’s possible digits in small.'],
    es: ['Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.', 'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla.'],
  },
  examples: [
    ex(['~1 < *3 > ~2'], 'In a row of 3, the middle square must be greater than the 1 and greater than the 2, so it is 3.', 'En una fila de 3, la casilla central debe ser mayor que el 1 y mayor que el 2, así que es 3.'),
    ex(['~1', '∧', '*3'], 'Signs also go between a square and the one below. This one points up, so the upper square is the smaller one.', 'También hay signos entre una casilla y la de debajo. Este apunta hacia arriba, así que la casilla de arriba es la menor.'),
    ex(['*1 < *2 < *3 < *4'], 'Three “<” signs in a row of 4 leave a single order: 1 < 2 < 3 < 4.', 'Tres signos «<» en una fila de 4 dejan un único orden: 1 < 2 < 3 < 4.'),
    ex(['. > *? > .'], 'In any grid, a square that is smaller than one neighbour and greater than another can be neither 1 nor N.', 'En cualquier cuadrícula, una casilla menor que una vecina y mayor que otra no puede ser ni 1 ni N.'),
  ],
  tips: {
    en: [
      'A square on the small side of a sign can’t be N, and one on the large side can’t be 1.',
      'Chains add up: a square that is greater than a square that is itself greater than a third one is at least 3.',
      'Once the signs have narrowed things down, finish like a Sudoku: look for the only place a digit fits in a row or column.',
      'Easy puzzles need only the tips above. Medium and Hard ones give very few digits and also call for the next one, Hard ones again and again.',
      'If two squares in a row or column can only hold the same two digits, no other square there can hold them. And a square smaller than two others in its row or column must leave room for both: on a 5×5 it is at most 3.',
    ],
    es: [
      'Una casilla en el lado menor de un signo no puede ser N, y una en el lado mayor no puede ser 1.',
      'Las cadenas se acumulan: una casilla mayor que otra que a su vez es mayor que una tercera vale al menos 3.',
      'Cuando los signos ya hayan acotado las opciones, termina como en un Sudoku: busca el único lugar donde cabe un dígito en una fila o columna.',
      'Los puzzles fáciles solo necesitan los consejos anteriores. Los medios y los difíciles dan muy pocos dígitos y piden también el siguiente; los difíciles, una y otra vez.',
      'Si dos casillas de una fila o columna solo admiten los mismos dos dígitos, ninguna otra puede llevarlos. Y una casilla menor que otras dos de su fila o columna debe dejar sitio para ambas: en un 5×5 vale 3 como mucho.',
    ],
  },
};
