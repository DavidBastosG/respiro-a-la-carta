import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'A region of 4 holds 1 to 4. Equal numbers never touch, even diagonally.', es: 'Región de 4 casillas: del 1 al 4. Iguales no se tocan, ni en diagonal.' },
  goal: {
    en: 'Fill every region with the numbers from 1 up to its size, so that equal numbers never touch.',
    es: 'Rellena cada región con los números del 1 hasta su tamaño, sin que dos números iguales se toquen.',
  },
  rules: {
    en: [
      'A region is a group of one to five squares inside a thick line. The colors repeat: they only help to tell a region from the one next to it.',
      'A region of three squares holds 1, 2 and 3; a region of five holds 1 to 5. A region of a single square is always a 1.',
      'Every number appears once in its region.',
      'Two equal numbers can’t be neighbours, not even diagonally, whether or not they are in the same region.',
    ],
    es: [
      'Una región es un grupo de una a cinco casillas rodeado por una línea gruesa. Los colores se repiten: solo ayudan a distinguir una región de su vecina.',
      'Una región de tres casillas contiene 1, 2 y 3; una de cinco, del 1 al 5. Una región de una sola casilla es siempre un 1.',
      'Cada número aparece una vez en su región.',
      'Dos números iguales no pueden ser vecinos, ni siquiera en diagonal, estén o no en la misma región.',
    ],
  },
  controls: {
    en: [
      'Tap a square, then a number on the pad. Tap the same number again (or ⌫) to clear it.',
      'Turn on Notes (✎) to jot down a square’s possible digits in small.',
      'The numbers too big for the selected square’s region are dimmed on the pad.',
      'A number turns red when it repeats in its region, touches an equal one, or is too big for its region.',
    ],
    es: [
      'Toca una casilla y luego un número del teclado. Toca el mismo número otra vez (o ⌫) para borrarlo.',
      'Activa Notas (✎) para apuntar en pequeño los dígitos posibles de una casilla.',
      'En el teclado se atenúan los números que no caben en la región de la casilla elegida.',
      'Un número se pone rojo cuando se repite en su región, toca a otro igual o es demasiado grande para su región.',
    ],
  },
  examples: [
    ex(
      { grid: ['1 3 2', '2 4 1', '1 3 2'], regions: ['a a b', 'a a b', 'c c c'], mark: 'ok' },
      'A solved 3×3. The region of four holds 1 to 4, the region of two holds 1 and 2, and the bottom row 1 to 3. No two equal numbers touch, not even at a corner.',
      'Un 3×3 resuelto. La región de cuatro contiene del 1 al 4, la de dos el 1 y el 2, y la fila de abajo del 1 al 3. No hay dos números iguales que se toquen, ni por una esquina.',
    ),
    ex(
      { grid: ['!2 .', '. !2'], regions: ['a b', 'a b'], mark: 'bad' },
      'Not allowed: two 2s touch at a corner. Diagonal neighbours count, even across regions.',
      'No permitido: dos 2 se tocan por una esquina. Las vecinas en diagonal cuentan, aunque sean de regiones distintas.',
    ),
    ex(
      { grid: ['1 !4 2'], regions: ['a a a'], mark: 'bad' },
      'Not allowed: a region of three squares only holds 1, 2 and 3.',
      'No permitido: una región de tres casillas solo contiene 1, 2 y 3.',
    ),
    ex(
      { grid: ['1 *.', '*. :x'], regions: ['a a', 'a b'] },
      'The region of three still needs its 2 and its 3, one in each highlighted square. The square with the ✕ touches both, so it can be neither 2 nor 3.',
      'A la región de tres le faltan el 2 y el 3, uno en cada casilla resaltada. La casilla de la ✕ toca a las dos, así que no puede ser ni 2 ni 3.',
    ),
  ],
  tips: {
    en: [
      'Start with the single squares (always 1) and with regions that are nearly full.',
      'A number rules itself out of all eight squares around it. When that leaves a square with one candidate, write it in.',
      'In every region, look for a number that fits in only one of its squares.',
      'If a number can only go in two or three squares of a region, a square outside it that touches all of them can’t hold that number, as in the last example.',
      'Easy puzzles need only the first three tips. Medium ones also need the fourth and, now and then, trying a number: if it leaves a square or a region with no way out, rule it out. Hard ones make you do that several times.',
    ],
    es: [
      'Empieza por las casillas sueltas (siempre 1) y por las regiones casi llenas.',
      'Un número se descarta a sí mismo en las ocho casillas que lo rodean. Si eso deja una casilla con un solo candidato, escríbelo.',
      'En cada región, busca un número que solo quepa en una de sus casillas.',
      'Si un número solo puede ir en dos o tres casillas de una región, una casilla de fuera que las toque todas no puede llevar ese número, como en el último ejemplo.',
      'Los fáciles solo piden los tres primeros consejos. Los medios piden también el cuarto y, a veces, probar un número: si deja alguna casilla o región sin salida, descártalo. En los difíciles tendrás que probar varias veces.',
    ],
  },
};
