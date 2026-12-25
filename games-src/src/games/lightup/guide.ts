import { ex, type RawGuide } from '../../core/guideKit';

/** The rules sheet for this game, in English and Spanish. */
export const guide: RawGuide = {
  aim: { en: 'Light every square. No bulb may light another. Each number counts the bulbs beside it.', es: 'Ilumínalo todo sin que dos bombillas se vean. Cada número cuenta las bombillas a sus lados.' },
  goal: {
    en: 'Light up every square that isn’t a wall with bulbs, without letting bulbs shine on each other.',
    es: 'Ilumina con bombillas todas las casillas que no son muro, sin que las bombillas se iluminen entre sí.',
  },
  rules: {
    en: [
      'A bulb lights its own square and every square in its row and column, in both directions, until a wall.',
      'Every square that isn’t a wall must be lit, including the ones you mark with a dot. Walls, the squares with a number and the blank ones of the same colour, don’t need light.',
      'No bulb may be lit by another bulb.',
      'A number on a wall says exactly how many bulbs are in the squares touching its sides (diagonals don’t count). Walls without a number can have any amount.',
    ],
    es: [
      'Una bombilla ilumina su casilla y todas las de su fila y columna, en ambos sentidos, hasta un muro.',
      'Todas las casillas que no son muro deben quedar iluminadas, también las que marques con un punto. Los muros, que son las casillas con número y las lisas del mismo color, no necesitan luz.',
      'Ninguna bombilla puede quedar iluminada por otra.',
      'Un número en un muro indica exactamente cuántas bombillas hay en las casillas que tocan sus lados (las diagonales no cuentan). Los muros sin número pueden tener cualquier cantidad.',
    ],
  },
  controls: {
    en: [
      'Tap a square to cycle: bulb → dot → empty. A dot is your own mark for a square you know has no bulb.',
      'Drag to put dots on several squares. Only empty squares change, so what you have already put stays.',
      'Lit squares turn yellow, and bulbs that light each other turn red. A wall number turns grey when it is met, and red when it has too many bulbs or too few free squares left for them.',
    ],
    es: [
      'Toca una casilla para alternar: bombilla → punto → vacía. El punto es tu propia marca para una casilla que sabes que no tiene bombilla.',
      'Arrastra para poner puntos en varias casillas. Solo cambian las vacías, así que no se borra lo que ya has puesto.',
      'Las casillas iluminadas se ponen amarillas, y las bombillas que se iluminan entre sí, rojas. El número de un muro se pone gris cuando se cumple, y rojo si le sobran bombillas o si ya no le caben.',
    ],
  },
  examples: [
    ex(
      ['. % . . .', '% %💡 % & .', '. % . . .'],
      'A bulb lights its row and column in both directions. The wall stops the light, so the square behind it stays dark.',
      'Una bombilla ilumina su fila y su columna en ambos sentidos. El muro corta la luz, así que la casilla de detrás queda a oscuras.',
    ),
    ex(
      { grid: ['% %💡 %', '%💡 &4 %💡', '% %💡 %'], mark: 'ok' },
      'A 4 has a bulb on each of its four sides. These bulbs don’t light each other: the wall is in the way.',
      'Un 4 tiene una bombilla en cada uno de sus cuatro lados. Estas bombillas no se iluminan entre sí: el muro está en medio.',
    ),
    ex(
      { grid: ['!💡 % % !💡'], mark: 'bad' },
      'Not allowed: two bulbs in the same row with no wall between them.',
      'No permitido: dos bombillas en la misma fila sin un muro entre ellas.',
    ),
  ],
  tips: {
    en: [
      'A wall whose number equals its free neighbours gets a bulb on each: always a 4, a 3 on the edge, a 2 in a corner. A 0 rules them all out.',
      'A square that is already lit can’t hold a bulb: mark it with a dot.',
      'If a dark square can only be lit from one place (sometimes itself), put a bulb there.',
      'Easy puzzles keep most wall numbers, and nearly every bulb follows from them. Medium ones need the tip about dark squares several times, and Hard ones leave more than half the bulbs to it.',
    ],
    es: [
      'Un muro cuyo número iguala sus vecinas libres lleva bombilla en todas: siempre un 4, un 3 en el borde, un 2 en una esquina. Un 0 las descarta todas.',
      'Una casilla ya iluminada no puede tener bombilla: márcala con un punto.',
      'Si una casilla a oscuras solo puede iluminarse desde un sitio (a veces, ella misma), pon la bombilla ahí.',
      'Los puzzles fáciles conservan la mayoría de los números de los muros, y casi todas las bombillas salen de ellos. Los medios piden varias veces el consejo de las casillas a oscuras, y los difíciles le dejan más de la mitad de las bombillas.',
    ],
  },
};
